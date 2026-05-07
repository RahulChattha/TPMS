import { NextResponse } from 'next/server';
import { connectDb } from '../../../../helper/db';
import { Student } from '../../../../models/student';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';

const PUBLIC_UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'resumes');

export async function GET(request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ message: 'Unauthorized', error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return NextResponse.json({ message: 'Invalid token', error: 'Token verification failed' }, { status: 401 });
    }

    await connectDb();

    const student = await Student.findById(decoded.userId).select('personalInfo academicInfo placementInfo');
    if (!student) {
      return NextResponse.json({ message: 'Student not found', error: 'Invalid token' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Profile retrieved successfully', data: student }, { status: 200 });
  } catch (error) {
    console.error('Profile GET error:', error);
    return NextResponse.json({ message: 'Server error', error: error.message || 'Unable to retrieve profile' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ message: 'Unauthorized', error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return NextResponse.json({ message: 'Invalid token', error: 'Token verification failed' }, { status: 401 });
    }

    await connectDb();

    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json({ message: 'Validation error', error: 'Content-Type must be multipart/form-data' }, { status: 400 });
    }

    const formData = await request.formData();
    const resumeFile = formData.get('resume');

    if (!resumeFile || typeof resumeFile === 'string') {
      return NextResponse.json({ message: 'Validation error', error: 'Resume file is required' }, { status: 400 });
    }

    const fileName = resumeFile.name || '';
    const fileType = resumeFile.type || '';
    if (fileType !== 'application/pdf' && !fileName.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json({ message: 'Validation error', error: 'Only PDF files are allowed' }, { status: 400 });
    }

    const student = await Student.findById(decoded.userId);
    if (!student) {
      return NextResponse.json({ message: 'Student not found', error: 'Invalid token' }, { status: 404 });
    }

    await fs.promises.mkdir(PUBLIC_UPLOAD_DIR, { recursive: true });
    const safeFileName = `${student._id}-${Date.now()}.pdf`;
    const filePath = path.join(PUBLIC_UPLOAD_DIR, safeFileName);
    const buffer = Buffer.from(await resumeFile.arrayBuffer());

    await fs.promises.writeFile(filePath, buffer);

    student.placementInfo.resume = {
      fileName: safeFileName,
      fileUrl: `/uploads/resumes/${safeFileName}`,
      uploadedAt: new Date()
    };

    await student.save();

    return NextResponse.json({ message: 'Resume uploaded successfully', data: student.placementInfo.resume }, { status: 200 });
  } catch (error) {
    console.error('Profile POST error:', error);
    return NextResponse.json({ message: 'Server error', error: error.message || 'Unable to upload resume' }, { status: 500 });
  }
}
