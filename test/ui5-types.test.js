const assert = require("node:assert/strict")
const childProcess = require("node:child_process")
const fs = require("node:fs/promises")
const os = require("node:os")
const path = require("node:path")
const test = require("node:test")
const { run } = require("../dist")

for (const [name, manifest, expected, install] of [
    ["SAPUI5", { devDependencies: { "@sapui5/types": "1.120.11" } }, "@sapui5/types", false],
    ["OpenUI5", { devDependencies: { "@openui5/types": "~1.120.0" } }, "@openui5/types", false],
    ["legacy types", { dependencies: { "@sapui5/ts-types-esm": "1.108.0" } }, "@sapui5/ts-types-esm", false],
    ["no UI5 types", {}, "@openui5/types", true]
]) {
    test(`--ts with ${name}`, async (t) => {
        const cwd = process.cwd()
        const argv = process.argv
        const dir = await fs.mkdtemp(path.join(os.tmpdir(), "create-wdi5-"))
        t.after(async () => {
            process.argv = argv
            process.chdir(cwd)
            await fs.rm(dir, { recursive: true, force: true })
        })
        process.chdir(dir)
        process.argv = ["node", "wdi5", "--ts"]
        await fs.writeFile("package.json", JSON.stringify(manifest))
        const exec = t.mock.method(childProcess, "execSync", () => {})

        await run()

        const config = JSON.parse(await fs.readFile("webapp/test/e2e/tsconfig.json", "utf8"))
        assert.deepEqual(
            config.compilerOptions.types.filter((type) => type.includes("ui5/")),
            [expected]
        )
        const packages = exec.mock.calls[0].arguments[0].split(" ")
        assert.deepEqual(
            packages.filter((pkg) => pkg.includes("ui5/")),
            install ? [expected] : []
        )
        assert.ok(packages.includes("typescript"))
    })
}
