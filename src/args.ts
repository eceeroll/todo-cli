// todo-cli - args.ts
//
// Turns the command line into a Command. It does not read process.argv:
// main.ts passes `process.argv.slice(2)` in.
//
// Rules:
// - No `any`, no `as`.
// - Type every parameter and return value explicitly.
// - Write the checks with an index loop or direct indexing, no libraries.

import { UsageError } from "./errors";

// Command is a discriminated union, the discriminator is `kind`:
//   { kind: "add"; title: string | undefined }   undefined means "ask for it"
//   { kind: "list" }
//   { kind: "done"; id: number }

export type Command =
    | { kind: "add", title: string | undefined }
    | { kind: "list" }
    | { kind: "done", id: number }


export const USAGE = "usage: npm start -- <add [title] | list | done <id>>";


// ---------- parseArgs ----------
// parseArgs(args: string[]): Command
//
//   []                      throws UsageError(USAGE)
//   ["list"]                { kind: "list" }
//   ["list", "x"]           throws UsageError("unexpected argument: x")
//   ["add", "Buy milk"]     { kind: "add", title: "Buy milk" }
//   ["add", "  Buy milk "]  { kind: "add", title: "Buy milk" }   (trimmed)
//   ["add"]                 { kind: "add", title: undefined }
//   ["add", "  "]           throws UsageError("title must not be blank")
//   ["add", "a", "b"]       throws UsageError("unexpected argument: b")
//   ["done", "2"]           { kind: "done", id: 2 }
//   ["done"]                throws UsageError(USAGE)
//   ["done", "abc"]         throws UsageError("invalid id: abc")
//   ["done", "1.5"]         throws UsageError("invalid id: 1.5")
//   ["done", "0"]           throws UsageError("invalid id: 0")
//   ["done", "-3"]          throws UsageError("invalid id: -3")
//   ["done", "2", "3"]      throws UsageError("unexpected argument: 3")
//   ["remove", "1"]         throws UsageError("unknown command: remove")
//
// An id is a whole number of 1 or more.
// Titles with spaces must be quoted in the shell, so "a" and "b" above are
// two separate arguments.

export function parseArgs(args: string[]): Command {
    if (args.length === 0) throw new UsageError(USAGE);

    const [command, ...rest] = args;

    if (command === "list") {
        if (rest.length > 0) throw new UsageError(`unexpected argument: ${rest[0]}`);

        return { kind: "list" };
    } else if (command === "add") {
        if (rest.length > 1)
            throw new UsageError(`unexpected argument: ${rest[1]}`);

        const value = rest[0];

        if (value !== undefined && value.trim() === "")
            throw new UsageError(`title must not be blank`);

        return {
            kind: "add",
            title: value === undefined ? undefined : value.trim()
        };
    } else if (command === "done") {
        if (rest.length === 0) throw new UsageError(USAGE);

        if (rest.length > 1) throw new UsageError(`unexpected argument: ${rest[1]}`);

        const value = rest[0];
        const id = Number(value);

        if (!Number.isInteger(id) || id <= 0)
            throw new UsageError(`invalid id: ${value}`);

        return {
            kind: "done",
            id
        };
    } else {
        throw new UsageError(`unknown command: ${command}`)
    }
}

// ---------- Quick checks ----------
// Uncomment and run `npx tsx src/args.ts`.
//
// function show(args: string[]): void {
//     try {
//         console.log(parseArgs(args));
//     } catch (error: unknown) {
//         if (error instanceof UsageError) console.log(`UsageError: ${error.message}`);
//     }
// }
// for (const args of [
//     [], ["list"], ["list", "x"], ["add", "Buy milk"], ["add", "  Buy milk "], ["add"],
//     ["add", "  "], ["add", "a", "b"], ["done", "2"], ["done"], ["done", "abc"],
//     ["done", "1.5"], ["done", "0"], ["done", "-3"], ["done", "2", "3"], ["remove", "1"],
// ]) {
//     show(args);
// }