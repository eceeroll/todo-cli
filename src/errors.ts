// todo-cli - errors.ts
//
// Custom errors. Each one extends Error, calls super(message) and sets
// `name` to its class name. Export all three.
//
// UsageError(message)
//   The command was used wrongly (unknown command, missing or bad argument).
//
// TaskNotFoundError(id)
//   field: id (number)
//   message: `task ${id} not found`
//
// TaskFileError(message)
//   The tasks file cannot be used (invalid JSON or an unexpected shape).
//


export class UsageError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "UsageError";
    }
}

export class TaskNotFoundError extends Error {
    constructor(public id: number) {
        super(`task ${id} not found`);
        this.name = "TaskNotFoundError";
    }
}

export class TaskFileError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "TaskFileError";
    }
}