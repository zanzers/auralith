import openDatabase from "./db/database";
import createConversation, { addMessage, listMessages } from "./db/repository";
import { migrate } from "./db/schema";



Test();


const db = openDatabase();
migrate(db);

const id = createConversation(db, "TEST");

addMessage(db, id, "user", "Hello Auralith");


console.log(listMessages(db, id));
console.log( db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all());
db.close();





function Test(){
    console.log("--------------------------------");
    console.log("       AURALITH BACKEND");
    console.log("--------------------------------");

    console.log("Application: Auralith");
    console.log("Runtime: Node.js");
    console.log("Language: TypeScript");
    console.log("AI Integration: Claude Agent SDK");
    console.log("Database: SQLite");
    console.log("Status: Initializing...");

    console.log("--------------------------------");
    console.log("Backend initialized successfully.");
    console.log("--------------------------------");

}