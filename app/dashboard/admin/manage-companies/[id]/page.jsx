'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';

export default function CompanyDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [communicationText, setCommunicationText] = useState('');
  const [communicationStatus, setCommunicationStatus] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileUploadStatus, setFileUploadStatus] = useState('');

  // Check authentication and fetch company data
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const storedAdminData = localStorage.getItem('adminData');

    if (!token || !storedAdminData) {
      router.push('/login/admin');
      return;
    }

    try {
      JSON.parse(storedAdminData); // validation
      fetchCompanyDetails(id, token);
    } catch (error) {
      console.error('Error parsing admin data:', error);
      router.push('/login/admin');
    }
  }, [router, id]);

  // Fetch company details
  const fetchCompanyDetails = async (companyId, token) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/Company/${id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch company details');
      }

      const data = await response.json();
      setCompany(data.data);
    } catch (error) {
      console.error('Error fetching company details:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCommunicationSubmit = async () => {
    if (!communicationText.trim()) {
      setCommunicationStatus('Please enter a communication message.');
      return;
    }
    setCommunicationStatus('Sending...');
    const token = localStorage.getItem('authToken');

    try {
      const response = await fetch(`/api/Company/${id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: communicationText,
          recipientCount: company?.appliedStudents?.length || 0
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send communication');
      }

      const data = await response.json();
      setCompany(data.data);
      setCommunicationText('');
      setCommunicationStatus('Communication sent successfully.');
    } catch (error) {
      console.error('Error sending communication:', error);
      setCommunicationStatus(error.message);
    }
  };

  const handleFileChange = (e) => {
    const inputFile = e.target.files?.[0];
    setSelectedFile(inputFile || null);
    setFileUploadStatus('');
  };

  const handleFileUpload = async () => {
    if (!selectedFile) {
      setFileUploadStatus('Please choose a file to upload.');
      return;
    }

    setFileUploadStatus('Uploading...');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      const token = localStorage.getItem('authToken');

      const response = await fetch(`/api/Company/${id}/upload-selected-file`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'File upload failed');
      }

      const data = await response.json();
      setCompany((prev) => ({
        ...prev,
        selectedStudentsFile: data.data
      }));
      setSelectedFile(null);
      setFileUploadStatus('File uploaded successfully.');
    } catch (error) {
      console.error('Error uploading file:', error);
      setFileUploadStatus(error.message);
    }
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800';
      case 'Closed':
        return 'bg-red-100 text-red-800';
      case 'Completed':
        return 'bg-blue-100 text-blue-800';
      case 'Cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link
            href="/dashboard/admin/manage-companies"
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
          >
            Back to Companies
          </Link>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Company Not Found</h2>
          <p className="text-gray-600 mb-4">The company you are looking for does not exist.</p>
          <Link
            href="/dashboard/admin/manage-companies"
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
          >
            Back to Companies
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{company.companyName}</h1>
                <p className="mt-2 text-sm text-gray-600">
                  Company Details and Applications
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <Link
                  href="/dashboard/admin/manage-companies"
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  Back to Companies
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Company Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Basic Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Company Name</label>
                  <p className="mt-1 text-sm text-gray-900">{company.companyName}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Industry</label>
                  <p className="mt-1 text-sm text-gray-900">{company.industry}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Website</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {company.website ? (
                      <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                        {company.website}
                      </a>
                    ) : 'Not provided'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(company.status)}`}>
                    {company.status}
                  </span>
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <p className="mt-1 text-sm text-gray-900">{company.description}</p>
              </div>
            </div>

            {/* Job Details */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Job Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Job Role</label>
                  <p className="mt-1 text-sm text-gray-900">{company.jobDetails.jobRole}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Job Type</label>
                  <p className="mt-1 text-sm text-gray-900">{company.jobDetails.jobType}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Work Mode</label>
                  <p className="mt-1 text-sm text-gray-900">{company.jobDetails.workMode}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Locations</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {company.jobDetails.locations && company.jobDetails.locations.length > 0
                      ? company.jobDetails.locations.join(', ')
                      : 'Not specified'}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700">Job Description</label>
                <p className="mt-1 text-sm text-gray-900 whitespace-pre-line">{company.jobDetails.jobDescription}</p>
              </div>
            </div>

            {/* Package Details */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Package Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">CTC</label>
                  <p className="mt-1 text-sm text-gray-900">₹{company.packageDetails.ctc.toLocaleString('en-IN')} LPA</p>
                </div>
                {company.packageDetails.baseSalary && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Base Salary</label>
                    <p className="mt-1 text-sm text-gray-900">₹{company.packageDetails.baseSalary.toLocaleString('en-IN')}</p>
                  </div>
                )}
                {company.packageDetails.stipend && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Stipend</label>
                    <p className="mt-1 text-sm text-gray-900">₹{company.packageDetails.stipend.toLocaleString('en-IN')}</p>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Bond</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {company.packageDetails.bond.hasBond
                      ? `Yes (${company.packageDetails.bond.duration} years, ₹${company.packageDetails.bond.amount?.toLocaleString('en-IN') || 'N/A'})`
                      : 'No'}
                  </p>
                </div>
              </div>
            </div>

            {/* Eligibility Criteria */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Eligibility Criteria</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Minimum CGPA</label>
                  <p className="mt-1 text-sm text-gray-900">{company.eligibilityCriteria.minimumCGPA}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Allowed Backlogs</label>
                  <p className="mt-1 text-sm text-gray-900">{company.eligibilityCriteria.allowedBacklogs}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Courses</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {company.eligibilityCriteria.courses && company.eligibilityCriteria.courses.length > 0
                      ? company.eligibilityCriteria.courses.join(', ')
                      : 'All courses eligible'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Branches</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {company.eligibilityCriteria.branches && company.eligibilityCriteria.branches.length > 0
                      ? company.eligibilityCriteria.branches.join(', ')
                      : 'All branches eligible'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Graduation Year</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {company.eligibilityCriteria.graduationYear && company.eligibilityCriteria.graduationYear.length > 0
                      ? company.eligibilityCriteria.graduationYear.join(', ')
                      : 'All years eligible'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Gap Year Allowed</label>
                  <p className="mt-1 text-sm text-gray-900">{company.eligibilityCriteria.gapYearAllowed ? 'Yes' : 'No'}</p>
                </div>
              </div>
            </div>

            {/* Selection Process */}
            {company.selectionProcess && company.selectionProcess.rounds && company.selectionProcess.rounds.length > 0 && (
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Selection Process</h2>
                <div className="space-y-3">
                  {company.selectionProcess.rounds.map((round, index) => (
                    <div key={index} className="border-l-4 border-blue-500 pl-4">
                      <h3 className="text-sm font-medium text-gray-900">{round.roundName}</h3>
                      <p className="text-sm text-gray-600">{round.description}</p>
                    </div>
                  ))}
                </div>
                {company.selectionProcess.requiredDocuments && company.selectionProcess.requiredDocuments.length > 0 && (
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700">Required Documents</label>
                    <ul className="mt-1 text-sm text-gray-900 list-disc list-inside">
                      {company.selectionProcess.requiredDocuments.map((doc, index) => (
                        <li key={index}>{doc}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Timeline */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Important Dates</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Registration Start</label>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(company.timeline.registrationStartDate)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Registration End</label>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(company.timeline.registrationEndDate)}</p>
                </div>
                {company.timeline.driveDate && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Drive Date</label>
                    <p className="mt-1 text-sm text-gray-900">{formatDate(company.timeline.driveDate)}</p>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Posted On</label>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(company.timeline.postingDate)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Applications Summary */}
          <div className="space-y-6">
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Applications Summary</h2>
              <div className="text-center">
                <div className="text-4xl font-bold text-blue-600">{company.appliedStudents?.length || 0}</div>
                <div className="text-sm text-gray-600">Total Applications</div>
              </div>
            </div>

            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Admin Communication</h2>
              <label className="block text-sm font-medium text-gray-700">Message</label>
              <textarea
                value={communicationText}
                onChange={(e) => setCommunicationText(e.target.value)}
                className="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                rows={4}
                placeholder="Provide update or instruction for applicants..."
              />
              <button
                onClick={handleCommunicationSubmit}
                className="mt-3 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700"
              >
                Save Communication
              </button>
              {communicationStatus && <p className="mt-2 text-sm text-gray-600">{communicationStatus}</p>}
            </div>

            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Upload Selected Students File</h2>
              <input type="file" accept=".csv,.xlsx,.xls,.pdf" onChange={handleFileChange} />
              <button
                onClick={handleFileUpload}
                className="mt-3 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Upload File
              </button>
              {fileUploadStatus && <p className="mt-2 text-sm text-gray-600">{fileUploadStatus}</p>}
              {company.selectedStudentsFile?.fileUrl && (
                <p className="mt-3 text-sm text-gray-600">
                  Uploaded File: <a href={company.selectedStudentsFile.fileUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-800">{company.selectedStudentsFile.fileName}</a>
                </p>
              )}
            </div>

            {/* Applied Students List */}
            {company.appliedStudents && company.appliedStudents.length > 0 && (
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Applied Students</h2>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {company.appliedStudents.map((application, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{application.studentId?.name || 'Unknown'}</p>
                        <p className="text-xs text-gray-600">{application.studentId?.email || 'N/A'}</p>
                        <p className="text-xs text-gray-500">Roll: {application.studentId?.rollNumber || 'N/A'}</p>
                      </div>
                      <div className="text-xs text-gray-500">
                        Applied: {formatDate(application.appliedAt)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Selected Students */}
            {company.selectedStudents && company.selectedStudents.length > 0 && (
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Selected Students</h2>
                <div className="space-y-3">
                  {company.selectedStudents.map((selection, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{selection.studentId?.name || 'Unknown'}</p>
                        <p className="text-xs text-gray-600">{selection.studentId?.email || 'N/A'}</p>
                      </div>
                      <div className="text-xs text-gray-500">
                        Selected: {formatDate(selection.selectedAt)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}