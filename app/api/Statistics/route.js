import { connectDb } from "@/helper/db";
import { Student } from "@/models/student";
import jwt from "jsonwebtoken";

export const GET = async (req) => {
  try {
    // Connect to database
    await connectDb();

    // Get token and verify admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No token provided" }), {
        status: 401,
      });
    }

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtError) {
      return new Response(JSON.stringify({ error: "Invalid or expired token" }), {
        status: 401,
      });
    }

    if (decoded.userType !== "admin") {
      return new Response(
        JSON.stringify({ error: "Only admins can access statistics" }),
        { status: 403 }
      );
    }

    // Get filter parameters from query
    const { searchParams } = new URL(req.url);
    const filterBranch = searchParams.get("branch");
    const filterCompany = searchParams.get("company");
    const filterPackageMin = searchParams.get("minPackage");
    const filterPackageMax = searchParams.get("maxPackage");

    // Build match stage for placed students
    const matchStage = {
      "placementInfo.placementStatus": "Placed",
    };

    if (filterBranch && filterBranch !== "All") {
      matchStage["academicInfo.branch"] = filterBranch;
    }

    if (filterCompany && filterCompany !== "All") {
      matchStage["placementInfo.placedCompany.companyName"] = filterCompany;
    }

    if (filterPackageMin || filterPackageMax) {
      matchStage["placementInfo.placedCompany.package"] = {};
      if (filterPackageMin) {
        matchStage["placementInfo.placedCompany.package"].$gte = parseFloat(
          filterPackageMin
        );
      }
      if (filterPackageMax) {
        matchStage["placementInfo.placedCompany.package"].$lte = parseFloat(
          filterPackageMax
        );
      }
    }

    // Get statistics for placed students by branch
    const byBranch = await Student.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$academicInfo.branch",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // Get statistics for placed students by company
    const byCompany = await Student.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$placementInfo.placedCompany.companyName",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 }, // Top 10 companies
    ]);

    // Get statistics for placed students by package range
    const byPackage = await Student.aggregate([
      { $match: matchStage },
      {
        $bucket: {
          groupBy: "$placementInfo.placedCompany.package",
          boundaries: [0, 5, 10, 15, 20, 25, 30],
          default: "Other",
          output: {
            count: { $sum: 1 },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Get total placed students
    const totalPlaced = await Student.countDocuments(matchStage);

    // Get all unique branches for filter dropdown
    const allBranches = await Student.aggregate([
      { $match: { "placementInfo.placementStatus": "Placed" } },
      { $group: { _id: "$academicInfo.branch" } },
      { $sort: { _id: 1 } },
    ]);

    // Get all unique companies for filter dropdown
    const allCompanies = await Student.aggregate([
      { $match: { "placementInfo.placementStatus": "Placed" } },
      {
        $group: {
          _id: "$placementInfo.placedCompany.companyName",
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Get package statistics
    const packageStats = await Student.aggregate([
      { $match: { "placementInfo.placementStatus": "Placed" } },
      {
        $group: {
          _id: null,
          minPackage: { $min: "$placementInfo.placedCompany.package" },
          maxPackage: { $max: "$placementInfo.placedCompany.package" },
          avgPackage: { $avg: "$placementInfo.placedCompany.package" },
        },
      },
    ]);

    return new Response(
      JSON.stringify({
        totalPlaced,
        byBranch,
        byCompany,
        byPackage,
        allBranches: allBranches.map((b) => b._id),
        allCompanies: allCompanies.map((c) => c._id),
        packageStats: packageStats[0] || {
          minPackage: 0,
          maxPackage: 0,
          avgPackage: 0,
        },
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error("Statistics error:", error);
    
    if (error.name === 'JsonWebTokenError') {
      return new Response(
        JSON.stringify({ error: "Invalid authentication token" }),
        { status: 401 }
      );
    }
    
    if (error.name === 'TokenExpiredError') {
      return new Response(
        JSON.stringify({ error: "Token expired. Please login again." }),
        { status: 401 }
      );
    }
    
    return new Response(
      JSON.stringify({ error: error.message || "Failed to fetch statistics" }),
      { status: 500 }
    );
  }
};
