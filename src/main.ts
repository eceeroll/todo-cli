// todo-cli - main.ts
//
// Entry point: reads the command, loads the tasks, runs the command, saves.
//
// Rules:
// - No `any`, no `as`.
// - The only try/catch of the program is in `main()`.
// - `catch (error: unknown)`. Check specific classes before general ones.


import path from "node:path";
import readline from "node:readline/promises";
import { parseArgs } from "./args";
import { TaskNotFoundError, TaskFileError, UsageError } from "./errors";
import { addTask, markDone, formatTasks } from "./tasks";
import { loadTasks, saveTasks } from "./storage";

const FILE: string = path.join(process.cwd(), "tasks.json");


// ---------- 1. askTitle ----------
// askTitle(): Promise<string>
// Asks "Title: " with node:readline/promises and returns the trimmed answer.
// A blank answer throws UsageError("title must not be blank").
//
// Close the readline interface in `finally`. If the program does not exit
// after the question, the interface is still open.
// The Learn page "Accept input from the command line in Node.js" shows
// how to create the interface and ask a question.

async function askTitle(): Promise<string> {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    try {
        const answer = await rl.question("Title: ");
        const title = answer.trim();

        if (title === "") throw new UsageError("title must not be blank");

        return title;
    } finally {
        rl.close();
    }
}

// ---------- 2. main ----------
// main(): Promise<void>
// try:
//   1. command = parseArgs(process.argv.slice(2))
//   2. tasks = await loadTasks(FILE)
//   3. switch on command.kind:
//      "list": console.log(formatTasks(tasks))
//      "add":  title = command.title, or await askTitle() if it is undefined.
//              addTask, saveTasks, then log `added: ${id}. ${title}`
//      "done": markDone, saveTasks, then log `done: ${id}. ${title}`
//      Make the switch exhaustive: a new Command kind must be a compile
//      error. Use a `never` check in `default`.
// catch (error: unknown), most specific first:
//   UsageError         -> console.error(error.message), exit code 2
//   TaskNotFoundError  -> console.error(error.message), exit code 1
//   TaskFileError      -> console.error(error.message), exit code 1
//   any other Error    -> console.error(`unexpected: ${error.message}`), exit code 1
//   anything else      -> console.error("unknown error"), exit code 1
// Set the exit code with process.exitCode, do not call process.exit().

async function main(): Promise<void> {
    try {
        const command = parseArgs(process.argv.slice(2));
        const tasks = await loadTasks(FILE);

        switch (command.kind) {
            case "list": {
                console.log(formatTasks(tasks));
                break;
            }
            case "add": {
                const title = command.title ?? await askTitle();
                const result = addTask(tasks, title);

                await saveTasks(FILE, result.tasks);

                console.log(`added: ${result.task.id}. ${result.task.title}`);
                break;
            }
            case "done": {
                const result = markDone(tasks, command.id);

                await saveTasks(FILE, result.tasks);

                console.log(`done: ${result.task.id}. ${result.task.title}`);
                break;
            }
            default: {
                const exhaustiveCheck: never = command;
                throw new Error(`unhandled command: ${exhaustiveCheck}`);
            }
        }
    } catch (error: unknown) {
        if (error instanceof UsageError) {
            console.error(error.message);
            process.exitCode = 2;
        } else if (error instanceof TaskNotFoundError) {
            console.error(error.message);
            process.exitCode = 1;
        } else if (error instanceof TaskFileError) {
            console.error(error.message);
            process.exitCode = 1;
        } else if (error instanceof Error) {
            console.error(`unexpected: ${error.message}`);
            process.exitCode = 1;
        } else {
            console.error("unknown error");
            process.exitCode = 1;
        }
    }
}

main();

// ---------- Manual checks ----------
// Run each command, then `echo $?` for the exit code.
//
//   npm start -- list                  No tasks yet.                      (0)
//   npm start -- add "Buy milk"        added: 1. Buy milk                 (0)
//   npm start -- add "Call Ayşe"       added: 2. Call Ayşe                (0)
//   npm start -- list                  1. [ ] Buy milk
//                                      2. [ ] Call Ayşe                   (0)
//   npm start -- done 1                done: 1. Buy milk                  (0)
//   npm start -- list                  1. [x] Buy milk
//                                      2. [ ] Call Ayşe                   (0)
//   npm start -- add                   asks "Title: ", then adds it       (0)
//   npm start -- done 9                task 9 not found                   (1)
//   npm start -- done abc              invalid id: abc                    (2)
//   npm start -- add "  "              title must not be blank            (2)
//   npm start -- remove 1              unknown command: remove            (2)
//   npm start                          usage: ...                         (2)
//
// Then break the file by hand:
//   echo "{" > tasks.json              tasks.json is not valid JSON       (1)
//   echo '{"a": 1}' > tasks.json       tasks.json has an unexpected format (1)
//   rm tasks.json                      list works again                   (0)