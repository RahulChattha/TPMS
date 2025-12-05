import { NextResponse } from 'next/server';
import { connectDb } from '../../../../../helper/db';
import { Student } from '../../../../../models/student';
//import bcrypt from 'bcryptjs';

/**
 * POST: Register a new student
 * @route POST /api/auth/student/register
 * @access Public
 */
export async function POST(request) {
  try {
    // Connect to MongoDB
    await connectDb();

    // Parse request body
    const body = await request.json();

    // Validate required fields
    const requiredFields = [
      'personalInfo.firstName',
      'personalInfo.lastName',
      'personalInfo.email',
      'personalInfo.phone',
      'personalInfo.dateOfBirth',
      'personalInfo.gender',
      'academicInfo.enrollmentNumber',
      'academicInfo.course',
      'academicInfo.branch',
      'academicInfo.semester',
      'academicInfo.yearOfAdmission',
      'academicInfo.expectedGraduationYear',
      'academicInfo.cgpa',
      'previousEducation.XthMarks.percentage',
      'previousEducation.XIIthMarks.percentage',
      'accountInfo.password'
    ];

    // Check if all required fields are present

    for (const field of requiredFields) {
      const keys = field.split('.');
      let value = body;
      
      for (const key of keys) {
        value = value?.[key];
      }
      
      if (value === undefined || value === null || value === '') {
        return NextResponse.json(
          {
            message: 'Validation error',
            error: `Missing required field: ${field}`
          },
          { status: 400 }
        );
      }
    }

    // Check if student already exists
    const existingStudent = await Student.findOne({
      $or: [
        { 'personalInfo.email': body.personalInfo.email },
        { 'academicInfo.enrollmentNumber': body.academicInfo.enrollmentNumber }
      ]
    });

    if (existingStudent) {
      const duplicateField = 
        existingStudent.personalInfo.email === body.personalInfo.email 
          ? 'email' 
          : 'enrollment number';
      
      return NextResponse.json(
        {
          message: 'Student already exists',
          error: `A student with this ${duplicateField} is already registered`
        },
        { status: 409 }
      );
    }

    // Validate CGPA
    if (body.academicInfo.cgpa < 0 || body.academicInfo.cgpa > 10) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: 'CGPA must be between 0 and 10'
        },
        { status: 400 }
      );
    }

    // Validate percentages
    if (body.previousEducation.XthMarks.percentage < 0 || 
        body.previousEducation.XthMarks.percentage > 100) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: '10th percentage must be between 0 and 100'
        },
        { status: 400 }
      );
    }

    if (body.previousEducation.XIIthMarks.percentage < 0 || 
        body.previousEducation.XIIthMarks.percentage > 100) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: '12th percentage must be between 0 and 100'
        },
        { status: 400 }
      );
    }

    // Hash password
    //const salt = await bcrypt.genSalt(10);
    //const hashedPassword = await bcrypt.hash(body.accountInfo.password, salt);

    // Prepare student data
    const studentData = {
      personalInfo: {
        firstName: body.personalInfo.firstName.trim(),
        lastName: body.personalInfo.lastName.trim(),
        email: body.personalInfo.email.toLowerCase().trim(),
        phone: body.personalInfo.phone,
        dateOfBirth: new Date(body.personalInfo.dateOfBirth),
        gender: body.personalInfo.gender,
        address: {
          street: body.personalInfo.address?.street || '',
          city: body.personalInfo.address?.city || '',
          state: body.personalInfo.address?.state || '',
          pincode: body.personalInfo.address?.pincode || ''
        }
      },
      academicInfo: {
        enrollmentNumber: body.academicInfo.enrollmentNumber.trim(),
        course: body.academicInfo.course,
        branch: body.academicInfo.branch,
        semester: body.academicInfo.semester,
        yearOfAdmission: body.academicInfo.yearOfAdmission,
        expectedGraduationYear: body.academicInfo.expectedGraduationYear,
        cgpa: body.academicInfo.cgpa,
        backlogs: body.academicInfo.backlogs || 0
      },
      previousEducation: {
        XthMarks: {
          percentage: body.previousEducation.XthMarks.percentage,
          board: body.previousEducation.XthMarks.board || '',
          yearOfPassing: body.previousEducation.XthMarks.yearOfPassing || null
        },
        XIIthMarks: {
          percentage: body.previousEducation.XIIthMarks.percentage,
          board: body.previousEducation.XIIthMarks.board || '',
          stream: body.previousEducation.XIIthMarks.stream || '',
          yearOfPassing: body.previousEducation.XIIthMarks.yearOfPassing || null
        },
        diploma: {
          hasCompleted: body.previousEducation.diploma?.hasCompleted || false,
          percentage: body.previousEducation.diploma?.percentage || null,
          specialization: body.previousEducation.diploma?.specialization || '',
          yearOfPassing: body.previousEducation.diploma?.yearOfPassing || null
        }
      },
      placementInfo: {
        isPlacementEligible: body.placementInfo?.isPlacementEligible ?? true,
        appliedCompanies: [],
        placementStatus: 'Not Placed',
        placedCompany: {}
      },
      accountInfo: {
        password: body.accountInfo.password,
        isActive: true,
        isVerified: false,
        lastLogin: null
      }
    };

    // Create new student
    const newStudent = new Student(studentData);
    await newStudent.save();

    // Remove password from response
    //const studentResponse = newStudent.toObject();
    //delete studentResponse.accountInfo.password;

    // Return success response
    return NextResponse.json(
      {
        message: 'Student registered successfully',
        // data: {
        //   id: studentResponse._id,
        //   email: studentResponse.personalInfo.email,
        //   enrollmentNumber: studentResponse.academicInfo.enrollmentNumber,
        //   fullName: `${studentResponse.personalInfo.firstName} ${studentResponse.personalInfo.lastName}`,
        //   isVerified: studentResponse.accountInfo.isVerified
        // }
      },
      { status: 201 }
    );

  } 
  catch (error) {
    console.error('Student registration error:', error);

   // Handle duplicate key error


    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return NextResponse.json(
        {
          message: 'Duplicate entry',
          error: `This ${field} is already registered`
        },
        { status: 409 }
      );
    }

    // Handle validation errors

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return NextResponse.json(
        {
          message: 'Validation error',
          error: errors.join(', ')
        },
        { status: 400 }
      );
    }

    // Generic error

    return NextResponse.json(
      {
        message: 'Server error',
        error: error.message || 'Failed to register student'
      },
      { status: 500 }
    );
  }
}