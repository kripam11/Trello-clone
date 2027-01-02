import express from "express";

import issueRouter from "./routes/issue"
import sectionRouter from "./routes/section";
import authRouter from "./routes/auth";
import commRouter from "./routes/comment";
import inviteRouter from "./routes/invite";
import orgRouter from "./routes/org";
import boardRouter from "./routes/board";

const app = express();
app.use(express.json());

app.use("/api/v1",authRouter);
app.use("/api/v1/",sectionRouter);
app.use("/api/v1",commRouter);
app.use("/api/v1/",orgRouter);
app.use("/api/v1",boardRouter);
app.use("/api/v1/",issueRouter);
app.use("/api/v1",inviteRouter);

// export function sum(a:Number, b:Number){
//     return a+b;
// }
app.listen(3000);