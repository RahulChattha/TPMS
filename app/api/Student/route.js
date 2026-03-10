import { connectDb } from "@/helper/db";
import { Student } from "@/models/student";
import jwt from "jsonwebtoken";

export async function GET(req) {
  try {
    // Verify admin token
    const token = req.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return Response.json(
        { error: 'Unauthorized: No token provided' },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.userType !== 'admin') {
      return Response.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 403 }
      );
    }

    // Connect to database
    await connectDb();

    // Get filter parameters from query
    const { searchParams } = new URL(req.url);
    const placementStatus = searchParams.get('placementStatus');
    const minCGPA = searchParams.get('minCGPA');
    const maxCGPA = searchParams.get('maxCGPA');
    const graduationYear = searchParams.get('graduationYear');
    const branch = searchParams.get('branch');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;

    // Build filter object
    const filter = {};

    if (placementStatus && placementStatus !== 'All') {
      filter['placementInfo.placementStatus'] = placementStatus;
    }

    if (minCGPA) {
      filter['academicInfo.cgpa'] = {
        ...filter['academicInfo.cgpa'],
        $gte: parseFloat(minCGPA)
      };
    }

    if (maxCGPA) {
      filter['academicInfo.cgpa'] = {
        ...filter['academicInfo.cgpa'],
        $lte: parseFloat(maxCGPA)
      };
    }

    if (graduationYear && graduationYear !== 'All') {
      filter['academicInfo.expectedGraduationYear'] = parseInt(graduationYear);
    }

    if (branch && branch !== 'All') {
      filter['academicInfo.branch'] = branch;
    }

    // Add search filter for name or email
    if (search) {
      filter['$or'] = [
        { 'personalInfo.firstName': { $regex: search, $options: 'i' } },
        { 'personalInfo.lastName': { $regex: search, $options: 'i' } },
        { 'personalInfo.email': { $regex: search, $options: 'i' } },
        { 'academicInfo.enrollmentNumber': { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate skip for pagination
    const skip = (page - 1) * limit;

    // Fetch students with filters
    const students = await Student.find(filter)
      .select(
        'personalInfo.firstName personalInfo.lastName personalInfo.email personalInfo.phone ' +
        'academicInfo.enrollmentNumber academicInfo.branch academicInfo.cgpa ' +
        'academicInfo.expectedGraduationYear placementInfo.placementStatus ' +
        'placementInfo.placedCompany'
      )
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination
    const total = await Student.countDocuments(filter);

    return Response.json(
      {
        data: students,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit)
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching students:', error);

    if (error.name === 'JsonWebTokenError') {
      return Response.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    return Response.json(
      { error: error.message || 'Failed to fetch students' },
      { status: 500 }
    );
  }
}
