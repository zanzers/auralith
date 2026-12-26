import { Database } from "better-sqlite3";


export default function createConversation(db: Database, title: string) {

    const result = db.prepare("INSERT INTO conversations (title) VALUES (?)").run(title);
    return Number(result.lastInsertRowid);
}


export function addMessage( db:Database, conversationId: number, role: "user" | "assistant", content: string){

  db.prepare(
    "INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)"
    ).run(conversationId, role, content);
}


export function listMessages(db: Database, conversationId: number) {
    return db
        .prepare("SELECT * FROM messages WHERE conversation_id = ? ORDER BY id")
        .all(conversationId);
}