import path from "path";
import fs from "fs";
import { Request, Response } from "express";
import { hash } from "bcrypt";
import User from "../models/User";
import redisClient from "../config/redisClient";
import { ROLES_LIST } from "../utils/rolesList";
import {
  clearSpecificUserCache,
  clearUserCache,
} from "../services/cacheService";

// GET /api/users/:id - Get single user
export const getUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Check if user is requesting their own profile or is admin
    const user = await User.findOne({ username: req.user });
    if (!user) {
      res.status(404).json({ message: "Requesting user not found" });
      return;
    }

    const isAdmin = user.role === ROLES_LIST.Admin;
    const isOwnProfile = user._id.toString() === id;

    if (!isAdmin && !isOwnProfile) {
      res
        .status(403)
        .json({ message: "Forbidden - Can only view own profile" });
      return;
    }

    // Check cache
    const cacheKey = `user:${id}`;
    const cached = await redisClient.get(cacheKey);

    if (cached) {
      res.json(JSON.parse(cached));
      return;
    }

    // TODO: IF NO CACHE ARE WE SUPPOSED TO MAKE SURE EVERYTHING IS ACTUALLY DELETED/EMPTY BY RE-DELETING OR TRUST THE CHECK THROUGH AND THROUGH

    // Find user
    const foundUser = await User.findById(id)
      .select("-password -refreshToken")
      .lean()
      .exec();

    if (!foundUser) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Cache for 5 minutes
    await redisClient.setex(cacheKey, 300, JSON.stringify(foundUser));

    res.json(foundUser);
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

// GET /api/users - Get all users (admin only)
export const getAllUsers = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const {
      roles,
      page = 1,
      limit = 10,
      sort = "-createdAt",
      search,
    } = req.query;

    // Build query
    const query: any = {};

    // Filter by role
    if (roles) {
      query.roles = Number(roles);
    }

    // Search by username or email
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    // Check cache
    const cacheKey = `users:${JSON.stringify(query)}:${page}:${limit}:${sort}`;
    const cached = await redisClient.get(cacheKey);

    if (cached) {
      res.json(JSON.parse(cached));
      return;
    }

    // Pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Query database
    const users = await User.find(query)
      .select("-password -refreshToken") // Exclude sensitive fields
      .sort(sort as string)
      .skip(skip)
      .limit(Number(limit))
      .lean() // Returns plain JS objects (faster)
      .exec();

    // Get total count
    const total = await User.countDocuments(query);

    const result = {
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    };

    // Cache for 5 minutes
    await redisClient.setex(cacheKey, 300, JSON.stringify(result));

    res.json(result);
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

// PATCH /api/users/:id - Update user
export const updateUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const { username, email, password } = req.body;

    // Check if user is updating their own profile or is admin
    const user = await User.findOne({ username: req.user });
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const isAdmin = user.role === ROLES_LIST.Admin;
    const isOwnProfile = user._id.toString() === id;

    if (!isAdmin && !isOwnProfile) {
      res
        .status(403)
        .json({ message: "Forbidden - Can only update own profile" });
      return;
    }

    // Find user to update
    const foundUser = await User.findById(id);
    if (!foundUser) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Check for duplicate username/email
    if (username && username !== foundUser.username) {
      const duplicate = await User.findOne({ username });
      if (duplicate) {
        res.status(409).json({ message: "Username already exists" });
        return;
      }
      foundUser.username = username;
    }

    if (email && email !== foundUser.email) {
      const duplicate = await User.findOne({ email });
      if (duplicate) {
        res.status(409).json({ message: "Email already exists" });
        return;
      }
      foundUser.email = email;
    }

    if (password) {
      foundUser.password = await hash(password, 10);
    }

    await foundUser.save();

    await clearUserCache();
    await clearSpecificUserCache(`${id}`);

    const updatedUser = await User.findById(id)
      .select("-password -refreshToken")
      .lean();

    res.json({
      message: "User updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

// PATCH /api/users/:id/roles - Update user roles (admin only)
export const updateUserRole = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Prevent self-role modification
    const requestingUser = await User.findOne({ username: req.user });
    if (requestingUser && requestingUser._id.toString() === id) {
      res.status(400).json({ message: "Cannot modify your own role" });
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    user.role = role;
    await user.save();

    await clearUserCache();
    await clearSpecificUserCache(`${id}`);

    const updatedUser = await User.findById(id)
      .select("-password -refreshToken")
      .lean();

    res.json({
      message: "User role updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

// DELETE /api/users/:id - Delete user (admin only)
export const deleteUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;

    // Prevent self-deletion
    const requestingUser = await User.findOne({ username: req.user });
    if (requestingUser && requestingUser._id.toString() === id) {
      res.status(400).json({ message: "Cannot delete your own account" });
      return;
    }

    const user = await User.findByIdAndDelete(id).exec();
    console.log("User that was deleted", user);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // await user.deleteOne();
    await clearUserCache();
    await clearSpecificUserCache(`${id}`);

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

export const uploadProfilePicture = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ message: "No file uploaded" });
      return;
    }

    const user = await User.findOne({ username: req.user });
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Delete old profile picture if exists
    if (user.profilePicture) {
      const oldPicturePath = path.join(
        __dirname,
        "..",
        "..",
        user.profilePicture,
      );
      if (fs.existsSync(oldPicturePath)) {
        fs.unlinkSync(oldPicturePath);
        console.log("Old profile picture deleted");
      }
    }

    const filePath = `/uploads/profile-pictures/${req.file.filename}`;
    user.profilePicture = filePath;
    await user.save();

    await clearSpecificUserCache(`${user.id}`);
    await clearUserCache();

    res.json({
      message: "Profile picture uploaded successfully",
      profilePicture: filePath,
    });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

export const deleteProfilePicture = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const user = await User.findOne({ username: req.user });
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    if (!user.profilePicture) {
      res.status(400).json({ message: "No profile picture to delete" });
      return;
    }

    const picturePath = path.join(__dirname, "..", "..", user.profilePicture);
    if (fs.existsSync(picturePath)) {
      fs.unlinkSync(picturePath);
      console.log("Profile picture deleted from filesystem");
    }

    user.profilePicture = undefined;
    await user.save();

    await clearSpecificUserCache(`${user.id}`);
    await clearUserCache();

    res.json({ message: "Profile picture deleted successfully" });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};
