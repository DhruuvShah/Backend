require("dotenv").config();
const app = require('./src/app');
const connectDB = require('./src/db/db');

connectDB().then(() => {
    console.log("Connected to MongoDB");
    app.listen(3000, () => console.log("Server is running on port 3000"));
}).catch((error) => {
    console.error("Database connection failed", error.name, error.code);
    process.exitCode = 1;
});

