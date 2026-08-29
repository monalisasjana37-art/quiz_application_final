import dotenv from "dotenv";
dotenv.config();

import app from "./src/app.js";
import connectDB from "./src/DB/db.connect.js";

const PORT = process.env.PORT || 5000;

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server Running on Port ${PORT}`);
        });
    })
    .catch((error) => {
        console.log("Database Connection Failed");
        console.log(error.message);
    });