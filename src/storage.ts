// todo-cli - storage.ts
//
// Reading and writing the tasks file. This is the only file that touches
// the disk.
//
// Rules:
// - No `any`, no `as`.
// - Use `node:fs/promises` and `node:path`. No callback versions.
// - JSON from the file stays `unknown` until isTaskList checks it.
// - `catch (error: unknown)`: narrow before you use the error.

import { readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { TaskFileError } from "./errors";
import { isTaskList, type Task } from "./tasks";


// ---------- 1. isFileNotFound ----------
// isFileNotFound(error: unknown): boolean
// True when the error is a Node file error with `code === "ENOENT"`.
// Anything else (permission errors, strings, null) is false.
//
// Hint: an `Error` does not have a `code` property in its type. Check that
// the value is an Error and that it has a `code`, then compare it.

function isFileNotFound(error: unknown): boolean {
    return error instanceof Error && "code" in error && error.code === "ENOENT";
}

// ---------- 2. loadTasks ----------
// loadTasks(file: string): Promise<Task[]>
// - The file does not exist (ENOENT)  -> returns []
// - The text is not valid JSON        -> throw new TaskFileError(`${name} is not valid JSON`)
// - The JSON is not a list of tasks   -> throw new TaskFileError(`${name} has an unexpected format`)
// - Any other error (for example no permission) is thrown again as it is.
// `name` is path.basename(file), for example "tasks.json".
//
// Do not wrap everything in one big try/catch: each failure has its own
// message. Remember `return await` inside a try.

export async function loadTasks(filePath: string): Promise<Task[]> {
    const fileName = path.basename(filePath);
    let content: string;
    let data: unknown;

    // Read file
    try {
        content = await readFile(filePath, "utf-8");
    } catch (error: unknown) {
        if (isFileNotFound(error)) return [];
        throw error;
    }

    // Parse JSON
    try {
        data = JSON.parse(content);
    } catch {
        throw new TaskFileError(`${fileName} is not valid JSON`);
    }

    // Validate data
    if (!(isTaskList(data))) {
        throw new TaskFileError(`${fileName} has an unexpected format`);
    }

    return data;
}

// ---------- 3. saveTasks ----------
// saveTasks(file: string, tasks: Task[]): Promise<void>
// Writes the tasks as JSON with 2 spaces of indentation and a final newline.
//
// Optional): write to `${file}.tmp` first, then rename it over the real file. 
// Why is that safer if the program crashes in the middle of a write?
// If program crashes during the writing process, the file could be corrupted or incompleted. 

export async function saveTasks(filePath: string, tasks: Task[]): Promise<void> {
    const content = JSON.stringify(tasks, null, 2) + "\n";
    const tempPath = `${filePath}.tmp`;

    await writeFile(tempPath, content, "utf-8");
    await rename(tempPath, filePath);
}

// ---------- Quick checks ----------
// Uncomment and run `npx tsx src/storage.ts`.
// Try these files by hand in the folder you run from:
//   (no tasks.json)                    -> []
//   echo "{" > tasks.json              -> TaskFileError: tasks.json is not valid JSON
//   echo '{"a": 1}' > tasks.json       -> TaskFileError: tasks.json has an unexpected format
//   echo '[]' > tasks.json             -> []
//
// async function check(): Promise<void> {
//     const file = path.join(process.cwd(), "tasks.json");
//     try {
//         console.log(await loadTasks(file));
//         await saveTasks(file, [{ id: 1, title: "Buy milk", done: false }]);
//         console.log(await loadTasks(file));
//     } catch (error: unknown) {
//         if (error instanceof Error) console.log(`${error.name}: ${error.message}`);
//     }
// }
// check();