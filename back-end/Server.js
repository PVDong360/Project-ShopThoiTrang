require("dotenv").config();

const app = require("./App");
const sequelize = require("./config/db");

sequelize
    .authenticate()
    .then(() => {
        console.log("MySQL Connected");

        app.listen(process.env.PORT, () => {
            console.log(`Server running at ${process.env.PORT}`);
        });
    })
    .catch(err => {
        console.log(err);
    });