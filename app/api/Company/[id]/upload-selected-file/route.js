import { NextResponse } from 'next/server';
import { connectDb } from '../../../../../helper/db';
import { Company } from '../../../../../models/company';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';

export async function POST(request, { params }) {
  try {
    await connectDb();

    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ message: 'Unauthorized', error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return NextResponse.json({ message: 'Invalid token', error: 'Token verification failed' }, { status: 401 });
    }

    if (decoded.userType !== 'admin') {
      return NextResponse.json({ message: 'Forbidden', error: 'Only admins can upload selected student files' }, { status: 403 });
    }

    const { id } = params;
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ message: 'No file provided', error: 'Upload a valid file under field name "file"' }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const originalName = file.name;
    const safeName = `${Date.now()}_${originalName.replace(/[^a-zA-Z0-9_.-]/g, '_')}`;
    const absolutePath = path.join(uploadDir, safeName);
    const buffer = Buffer.from(await file.arrayBuffer());

    fs.writeFileSync(absolutePath, buffer);

    const fileUrl = `/uploads/${safeName}`;

    const company = await Company.findByIdAndUpdate(
      id,
      {
        selectedStudentsFile: {
          fileName: originalName,
          fileUrl,
          uploadedAt: new Date()
        }
      },
      { new: true }
    );

    if (!company) {
      return NextResponse.json({ message: 'Company not found', error: 'No company found with provided ID' }, { status: 404 });
    }

    return NextResponse.json({ message: 'File uploaded successfully', data: { fileName: originalName, fileUrl } }, { status: 200 });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json({ message: 'Server error', error: error.message || 'Failed to upload file' }, { status: 500 });
  }
}
