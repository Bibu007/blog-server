/////// app.js

const path = require("node:path");
const express = require("express");
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const router = require("./routes/index.js");
const cors = require("cors");

require("dotenv").config();

const app = express();
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const cookieParser = require("cookie-parser");

app.use(cookieParser());

/*
const sessionStore = new pgSession({
  pool,
  tableName: "sessions",
  createTableIfMissing: true,
});

app.use(
  session({
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24,
    },
  }),
);
*/

require("./config/passport");

app.use(
  cors({
    origin: [
      "http://localhost:5174",
      "http://localhost:5175",
      "https://blog-user.vercel.app",
      "https://blog-admin.vercel.app/",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  next();
});

app.use(passport.initialize());
//app.use(passport.session());

app.use("/", router);

app.use((req, res, next) => {
  //console.log(req.session);
  console.log(req.user);
  next();
});

app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    message: "Internal Server Error",
  });
});

app.listen(3004, (error) => {
  if (error) {
    throw error;
  }
  console.log("app listening on port 3004!");
});

//app.use(session({ secret: "cats", resave: false, saveUninitialized: false }));
//app.use(passport.session());

//app.get("/", (req, res) => res.render("index"));

/**
 * -------------- SESSION SETUP ----------------
 */
