
import { NextResponse } from 'next/server';
import { connectDb } from '../../../../../helper/db';
import { Student } from '../../../../../models/student';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

/**
 * POST: Student Login
 * @route POST /api/Auth/student/login
 * @access Public
 */
export async function POST(request) {
  try {
    
    await connectDb();

  
    const body = await request.json();
    const { email, password } = body;

    // Validate required fields
    if (!email || !password) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: 'Email and password are required'
        },
        { status: 400 }
      );
    }

    // Find student by email
    const student = await Student.findOne({
      'personalInfo.email': email.toLowerCase().trim()
    });

    if (!student) {
      return NextResponse.json(
        {
          message: 'Invalid credentials',
          error: 'No account found with this email'
        },
        { status: 401 }
      );
    }

    // Check if account is active
    if (!student.accountInfo.isActive) {
      return NextResponse.json(
        {
          message: 'Account inactive',
          error: 'Your account has been deactivated. Please contact admin.'
        },
        { status: 403 }
      );
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      password,
      student.accountInfo.password
    );

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          message: 'Invalid credentials',
          error: 'Incorrect password'
        },
        { status: 401 }
      );
    }

    // Update last login
    student.accountInfo.lastLogin = new Date();
    await student.save();

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: student._id,
        email: student.personalInfo.email,
        enrollmentNumber: student.academicInfo.enrollmentNumber,
        userType: 'student'
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Prepare response data (exclude sensitive information)
    const studentData = {
      id: student._id,
      personalInfo: {
        firstName: student.personalInfo.firstName,
        lastName: student.personalInfo.lastName,
        email: student.personalInfo.email,
        phone: student.personalInfo.phone
      },
      academicInfo: {
        enrollmentNumber: student.academicInfo.enrollmentNumber,
        course: student.academicInfo.course,
        branch: student.academicInfo.branch,
        semester: student.academicInfo.semester,
        cgpa: student.academicInfo.cgpa
      },
      placementInfo: {
        placementStatus: student.placementInfo.placementStatus,
        isPlacementEligible: student.placementInfo.isPlacementEligible
      },
      isVerified: student.accountInfo.isVerified
    };

    // Return success response with token
    return NextResponse.json(
      {
        message: 'Login successful',
        token,
        data: studentData
      },
      { 
        status: 200,
        headers: {
          'Set-Cookie': `token=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${7 * 24 * 60 * 60}`
        }
      }
    );

  } catch (error) {
    console.error('Login error:', error);

    return NextResponse.json(
      {
        message: 'Server error',
        error: error.message || 'Failed to login'
      },
      { status: 500 }
    );
  }
}

/**
 * GET: Get current logged-in student info (verify token)
 * @route GET /api/auth/student/login
 * @access Private
 */
export async function GET(request) {
  try {
    // Get token from authorization header
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        {
          message: 'Unauthorized',
          error: 'No token provided'
        },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Connect to database
    await connectDB();

    // Get student data
    const student = await Student.findById(decoded.userId).select('-accountInfo.password');

    if (!student) {
      return NextResponse.json(
        {
          message: 'Student not found',
          error: 'Invalid token'
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: 'Token valid',
        data: student
      },
      { status: 200 }
    );

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json(
        {
          message: 'Invalid token',
          error: 'Token verification failed'
        },
        { status: 401 }
      );
    }

    if (error.name === 'TokenExpiredError') {
      return NextResponse.json(
        {
          message: 'Token expired',
          error: 'Please login again'
        },
        { status: 401 }
      );
    }

    console.error('Token verification error:', error);
    return NextResponse.json(
      {
        message: 'Server error',
        error: error.message
      },
      { status: 500 }
    );
  }
}