const router = require("express").Router();
const passport = require("passport");
const jwt = require("jsonwebtoken");

const bcrypt = require("bcryptjs");
const userController = require("../controllers/userController.js");
const { isAuth, isAdmin } = require("./authMiddleware.js");
//const isAdmin = require("./authMiddleware").isAdmin;
//const isMember = require("./authMiddleware").isMember;

const prisma = require("../lib/prisma.js");

router.post("/post", isAuth, isAdmin, async (req, res, next) => {
  try {
    const post = await prisma.Post.create({
      data: {
        title: req.body.title,
        summary: req.body.summary,
        body: req.body.body,
        isPublished: req.body.isPublished,
        ownerId: req.user.id,
      },
    });

    res.status(201).json({
      message: "Post added successfully",
      post,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/sign-up", userController.addUser);

router.post("/login", (req, res, next) => {
  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);

    if (!user) {
      return res.status(401).json({
        message: info.message,
      });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, isAdmin: user.isAdmin },
      process.env.JWT_SECRET,
      {
        expiresIn: "1h",
      },
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: false, // true in production with HTTPS
      sameSite: "lax",
      maxAge: 60 * 60 * 1000, // 1 hour
    });

    res.json({
      message: "Login successful",
      user: user,
    });
  })(req, res, next);
});

router.post("/admin/login", (req, res, next) => {
  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);

    if (!user || (user && !user.isAdmin)) {
      return res.status(401).json({
        message: info?.message || "You're not an Admin",
      });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, isAdmin: user.isAdmin },
      process.env.JWT_SECRET,
      {
        expiresIn: "1h",
      },
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: false, // true in production with HTTPS
      sameSite: "lax",
      maxAge: 60 * 60 * 1000, // 1 hour
    });

    res.json({
      message: "Login successful",
      user: user,
    });
  })(req, res, next);
});

router.post("/:postId/comment", isAuth, async (req, res, next) => {
  try {
    //console.log("COMMENT ROUTE HIT");
    const post = await prisma.comment.create({
      data: {
        comment: req.body.comment,
        postId: Number(req.params.postId),
        ownerId: req.user.id,
      },
      include: {
        owner: {
          select: {
            username: true,
          },
        },
      },
    });

    res.status(201).json({
      message: "Comment added successfully",
      post,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/posts", async (req, res, next) => {
  try {
    const posts = await prisma.post.findMany({
      where: {
        isPublished: true,
      },

      include: {
        owner: {
          select: {
            username: true,
          },
        },
        comments: {
          include: {
            owner: {
              select: {
                username: true,
              },
            },
          },
        },
      },
    });

    res.status(200).json({
      posts,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/admin/posts", isAuth, isAdmin, async (req, res, next) => {
  try {
    const posts = await prisma.post.findMany({
      include: {
        owner: {
          select: {
            username: true,
          },
        },
        comments: {
          include: {
            owner: {
              select: {
                username: true,
              },
            },
          },
        },
      },
    });

    res.status(200).json({
      posts,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:postId/comments", async (req, res, next) => {
  try {
    const post = await prisma.post.findUnique({
      where: {
        id: Number(req.params.postId),
      },
      include: {
        comments: {
          include: {
            owner: {
              select: {
                username: true,
              },
            },
          },
        },
      },
    });

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    res.status(200).json({
      comments: post.comments,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/post/:id", async (req, res, next) => {
  try {
    const post = await prisma.post.findUnique({
      where: {
        id: Number(req.params.id),
      },
      include: {
        owner: {
          select: {
            username: true,
          },
        },
        comments: {
          include: {
            owner: {
              select: {
                username: true,
              },
            },
          },
        },
      },
    });

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    res.status(200).json({ post });
  } catch (err) {
    next(err);
  }
});

router.get("/admin/posts", isAuth, isAdmin, async (req, res, next) => {
  try {
    const posts = await prisma.post.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        owner: {
          select: {
            username: true,
          },
        },
        comments: {
          include: {
            owner: {
              select: {
                username: true,
              },
            },
          },
        },
      },
    });

    res.status(200).json({
      posts,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", (req, res, next) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: false, // true in production with HTTPS
    sameSite: "lax",
  });

  res.status(200).json({ message: "User logged out" });
});

router.get("/admin/me", isAuth, (req, res) => {
  res.json({
    user: req.user,
  });
});

router.patch("/:postId/publish", isAuth, async (req, res, next) => {
  try {
    const postId = Number(req.params.postId);

    const post = await prisma.post.findUnique({
      where: {
        id: postId,
      },
    });

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    const updatedPost = await prisma.post.update({
      where: {
        id: postId,
      },
      data: {
        isPublished: !post.isPublished,
      },
    });

    res.status(200).json({
      message: updatedPost.isPublished
        ? "Post published successfully"
        : "Post unpublished successfully",
      post: updatedPost,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
