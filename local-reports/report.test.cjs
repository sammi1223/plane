const {test} = require("node:test");
const assert = require("node:assert/strict");
const {JSDOM, VirtualConsole} = require("jsdom");
const path = require("node:path");
const fs = require("node:fs");
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

function openReport(t) {
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on("jsdomError", error => errors.push(error.message));
    const {window} = new JSDOM(html, {runScripts:"dangerously", virtualConsole});
    t.after(() => {
        window.close();
        assert.deepEqual(errors, []);
    });
    return window.document;
}
async function load(page, data) {
    const input = page.querySelector("#file");
    const text = typeof data === "string" ? data : JSON.stringify(data);
    const file = {size: Buffer.byteLength(text), text: async () => text};
    Object.defineProperty(input, "files", {value:[file], configurable:true});
    await input.onchange({target:input});
}
async function importValid(page, data) {
    await load(page, data);
    assert.equal(page.querySelector("#notice").textContent, "");
    assert.match(page.querySelector("#source").textContent, /Imported file/);
}
function change(page, selector, value) {
    const field = page.querySelector(selector);
    field.value = value;
    field.dispatchEvent(new page.defaultView.Event("change"));
}
const cards = page => Array.from(page.querySelectorAll("article b"), x => x.textContent);
const cells = page => Array.from(page.querySelectorAll("td"), x => x.textContent);

test("sample data, search, filtered export and reset", async t => {
    const page = openReport(t);
    const first = cells(page)[0];
    assert.ok(first);
    const field = page.querySelector("#filter");
    field.value = "impossible-match";
    field.oninput();
    assert.equal(cells(page).length, 0);
    assert.ok(page.querySelector("#save").disabled);
    field.value = first;
    field.oninput();
    const win = page.defaultView;
    let downloaded;
    win.Blob = Blob;
    win.URL.createObjectURL = blob => { downloaded = blob; return "blob:test"; };
    win.URL.revokeObjectURL = () => {};
    win.HTMLAnchorElement.prototype.click = function () { assert.match(this.download, /\.json$/); };
    page.querySelector("#save").click();
    const rows = JSON.parse(await downloaded.text());
    assert.equal(rows.length, page.querySelectorAll("tbody tr").length);
    assert.equal(String(Object.values(rows[0])[0]), first);
    page.querySelector("#demo").click();
    assert.equal(field.value, "");
});
test("invalid inputs do not overwrite the current report", async t => {
    const page = openReport(t);
    const prior = cells(page);
    for (const [data, warning] of [["{", /Invalid JSON/], [[], /non-empty/], [[{}], /record 1/]]) {
        await load(page, data);
        assert.match(page.querySelector("#notice").textContent, warning);
        assert.deepEqual(cells(page), prior);
    }
});
test("a slow file read cannot replace a newer sample selection", async t => {
    const page = openReport(t);
    const input = page.querySelector("#file");
    const pending = input.onchange({target: {files:[{size:2, text: async () => "[]"}]}});
    page.querySelector("#demo").click();
    await pending;
    assert.equal(page.querySelector("#notice").textContent, "");
    assert.match(page.querySelector("#source").textContent, /Synthetic/);
});
const task = {id:"1", name:"<img src=x>", state:{group:"started"}, target_date:"2028-02-29"};
test("leap day and seven-day window exclude closed and archived tasks", async t => {
    const page = openReport(t);
    await importValid(page, {results:[task, {...task,id:"2",target_date:"2028-03-08"},
        {...task,id:"3",target_date:null}, {...task,id:"4",state:{group:"cancelled"}},
        {...task,id:"5",completed_at:"2028-01-01"}, {...task,id:"6",archived_at:"2027-01-01"}]});
    change(page,"#asof","2028-03-01");
    assert.deepEqual(cards(page), ["1","1","1"]);
    assert.ok((cells(page)).includes("1d late"));
    assert.equal(page.querySelectorAll("img").length,0);
});
test("rejects impossible dates and overlapping pages", async t => {
    const page = openReport(t);
    await load(page,[{...task,target_date:"2027-02-29"}]);
    assert.match(page.querySelector("#notice").textContent, /record 1/);
    await load(page,[task,task]);
    assert.match(page.querySelector("#notice").textContent, /Duplicate ID/);
});
