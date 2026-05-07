'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function StudentProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [profile, setProfile] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const storedUserData = localStorage.getItem('userData');

    if (!token || !storedUserData) {
      router.push('/login/student');
      return;
    }

    fetchProfile(token);
  }, [router]);

  const fetchProfile = async (token) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/Student/profile', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || data.message || 'Unable to load profile');
        return;
      }

      setProfile(data.data);
    } catch (err) {
      console.error('Profile fetch error:', err);
      setError('Unable to load profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResumeChange = (event) => {
    setSuccess('');
    setError('');
    const file = event.target.files?.[0] || null;
    if (file && file.type !== 'application/pdf') {
      setError('Please upload a PDF file only.');
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const token = localStorage.getItem('authToken');
    if (!token) {
      router.push('/login/student');
      return;
    }

    if (!resumeFile) {
      setError('Please select a PDF resume file first.');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('resume', resumeFile);

      const response = await fetch('/api/Student/profile', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || data.message || 'Unable to upload resume');
        return;
      }

      setSuccess('Resume uploaded successfully.');
      setResumeFile(null);
      await fetchProfile(token);
    } catch (err) {
      console.error('Resume upload error:', err);
      setError('Unable to upload resume. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return 'N/A';
    return new Date(value).toLocaleString();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/dashboard/student" className="text-blue-600 hover:text-blue-800 font-semibold">
              ← Back to Dashboard
            </Link>
            <div className="text-sm text-gray-600">Student Profile</div>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Update Resume</h1>
          <p className="mt-2 text-gray-600">Upload your latest resume as a PDF so employers can view your most current application materials.</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="space-y-6">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                <p className="font-semibold">Error</p>
                <p>{error}</p>
              </div>
            )}
            {success && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
                <p className="font-semibold">Success</p>
                <p>{success}</p>
              </div>
            )}

            <div className="rounded-3xl bg-white p-6 shadow-sm border border-gray-200">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-gray-500">Name</p>
                  <p className="mt-2 text-gray-900">{profile?.personalInfo?.firstName} {profile?.personalInfo?.lastName}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-500">Email</p>
                  <p className="mt-2 text-gray-900">{profile?.personalInfo?.email}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-500">Course</p>
                  <p className="mt-2 text-gray-900">{profile?.academicInfo?.course}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-500">Branch</p>
                  <p className="mt-2 text-gray-900">{profile?.academicInfo?.branch}</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleUpload} className="rounded-3xl bg-white p-6 shadow-sm border border-gray-200">
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Upload Resume (PDF only)</label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleResumeChange}
                    className="mt-2 block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  <p className="mt-2 text-xs text-gray-500">Maximum file size 10MB. PDF only.</p>
                </div>

                {profile?.placementInfo?.resume?.fileUrl && (
                  <div className="rounded-2xl bg-gray-50 p-4 border border-gray-200">
                    <p className="text-sm font-semibold text-gray-700">Current Resume</p>
                    <p className="mt-2 text-sm text-gray-600">Uploaded: {formatDate(profile.placementInfo.resume.uploadedAt)}</p>
                    <Link href={profile.placementInfo.resume.fileUrl} target="_blank" className="mt-3 inline-flex items-center rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                      View Resume
                    </Link>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? 'Uploading...' : 'Upload Resume'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
