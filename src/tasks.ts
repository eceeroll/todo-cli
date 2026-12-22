// todo-cli - tasks.ts
//
// The Task type, the checks for data that comes from a file, and the pure
// functions that work on a list of tasks. Nothing here reads or writes files.
//
// Rules:
// - No `any`, no `as`.
// - Type every parameter and return value explicitly.
// - Functions here do not change the list they receive. They return a new one.

import { TaskNotFoundError } from "./errors";


// ---------- 1. Task, isTask, isTaskList ----------
// Task: id (number), title (string), done (boolean)
//
// Data read from a file is `unknown`. These checks make it a Task.
// isTask(value): value is Task
//   true only for a non-null object with the three fields of the right type.
//   Extra fields are allowed.
// isTaskList(value): value is Task[]
//   true only for an array in which every item is a Task.

export type Task = {
    id: number,
    title: string,
    done: boolean
}

export function isTask(value: unknown): value is Task {
    return (
        typeof value === "object" &&
        value !== null &&
        "id" in value &&
        typeof value.id === "number" &&
        "title" in value &&
        typeof value.title === "string" &&
        "done" in value &&
        typeof value.done === "boolean"
    )
};

export function isTaskList(value: unknown): value is Task[] {
    return (
        Array.isArray(value) &&
        value.every((item) => isTask(item))
    )
};


// ---------- 2. addTask ----------
// addTask(tasks, title): { tasks: Task[]; task: Task }
// Returns a new list with one more task, and that task.
// - id: the highest existing id + 1 (1 for an empty list)
// - title: trimmed
// - done: false
// The title is already checked by the caller, do not validate it here.

export function addTask(tasks: Task[], title: string): { tasks: Task[], task: Task } {

    // find the highest existing id
    const highestId = Math.max(...tasks.map(task => task.id), 0);

    const newTask: Task = {
        id: highestId + 1,
        title: title.trim(),
        done: false
    };

    const newTaskList = [...tasks, newTask];

    return { tasks: newTaskList, task: newTask };
}

// ---------- 3. markDone ----------
// markDone(tasks, id): { tasks: Task[]; task: Task }
// Returns a new list where the task with this id is done, and that task.
// Throws TaskNotFoundError(id) if there is no such task.
// The old list and the old task object are not changed.

export function markDone(tasks: Task[], id: number): { tasks: Task[], task: Task } {
    const task = tasks.find((task) => task.id === id);

    if (!task) throw new TaskNotFoundError(id);

    const updatedTask: Task = {
        ...task,
        done: true
    };

    const updatedTaskList = tasks.map((task) => task.id === id ? updatedTask : task);

    return { tasks: updatedTaskList, task: updatedTask };
}

// ---------- 4. formatTasks ----------
// formatTasks(tasks): string
// One line per task: `${id}. [x] ${title}` for done, `${id}. [ ] ${title}`
// for open. Lines are joined with "\n".
// An empty list gives "No tasks yet."

export function formatTasks(tasks: Task[]): string {
    if (tasks.length === 0) return "No tasks yet.";

    const result: string[] = [];

    for (const task of tasks) {
        const line = `${task.id}. [${task.done ? "x" : " "}] ${task.title}`;
        result.push(line);
    }

    return result.join("\n");
}

// ---------- Quick checks ----------
// Uncomment, run `npx tsx src/tasks.ts`, compare with the comments, then
// comment this block out again before you commit.
//
// console.log(isTask({ id: 1, title: "A", done: false }), isTask({ id: "1", title: "A", done: false }), isTask(null));
// // true false false
// console.log(isTaskList([]), isTaskList([{ id: 1 }]), isTaskList({ a: 1 }));
// // true false false
//
// const first = addTask([], "Buy milk");
// const second = addTask(first.tasks, "  Call Ayşe  ");
// console.log(first.task, second.task);
// // { id: 1, title: 'Buy milk', done: false } { id: 2, title: 'Call Ayşe', done: false }
// console.log(first.tasks.length, addTask([{ id: 5, title: "x", done: false }], "y").task.id);
// // 1 6
// //
// const finished = markDone(second.tasks, 1);
// console.log(finished.task, second.tasks[0]?.done);
// // { id: 1, title: 'Buy milk', done: true } false
// try {
//     markDone(second.tasks, 9);
// } catch (error: unknown) {
//     if (error instanceof TaskNotFoundError) console.log(error.message); // task 9 not found
// }
//
// console.log(formatTasks([]));
// No tasks yet.
// console.log(formatTasks(finished.tasks));
// 1. [x] Buy milk
// 2. [ ] Call Ayşe