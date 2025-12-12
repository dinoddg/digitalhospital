import { useState, useEffect } from 'react';
import { patientAPI } from '../../utils/api';
import { toast } from 'react-toastify';

const MedicalHistory = () => {
  const [medicalHistory, setMedicalHistory] = useState({
    bloodGroup: '',
    allergies: [],
    chronicDiseases: [],
    previousSurgeries: [],
    currentMedications: [],
    familyHistory: '',
    lifestyle: {
      smoking: '',
      alcohol: '',
      exercise: ''
    },
    vitals: {
      height: '',
      weight: '',
      bloodPressure: '',
      heartRate: ''
    },
    immunizations: []
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Temporary input fields for adding items
  const [newAllergy, setNewAllergy] = useState('');
  const [newDisease, setNewDisease] = useState('');
  const [newMedication, setNewMedication] = useState('');
  const [newSurgery, setNewSurgery] = useState('');
  const [newImmunization, setNewImmunization] = useState('');

  useEffect(() => {
    fetchMedicalHistory();
  }, []);

  const fetchMedicalHistory = async () => {
    try {
      const res = await patientAPI.getMedicalHistory();
      if (res.data) {
        setMedicalHistory({
          bloodGroup: res.data.bloodGroup || '',
          allergies: res.data.allergies || [],
          chronicDiseases: res.data.chronicDiseases || [],
          previousSurgeries: res.data.previousSurgeries || [],
          currentMedications: res.data.currentMedications || [],
          familyHistory: res.data.familyHistory || '',
          lifestyle: res.data.lifestyle || {
            smoking: '',
            alcohol: '',
            exercise: ''
          },
          vitals: res.data.vitals || {
            height: '',
            weight: '',
            bloodPressure: '',
            heartRate: ''
          },
          immunizations: res.data.immunizations || []
        });
      }
    } catch (error) {
      if (error.response?.status !== 404) {
        toast.error('Failed to load medical history');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Format the data properly before sending
      const dataToSend = {
        ...medicalHistory,
        // Ensure arrays are in the correct format
        allergies: medicalHistory.allergies.map(item => 
          typeof item === 'string' ? { name: item, severity: 'mild' } : item
        ),
        chronicDiseases: medicalHistory.chronicDiseases.map(item => 
          typeof item === 'string' ? { name: item, status: 'active' } : item
        ),
        currentMedications: medicalHistory.currentMedications.map(item => 
          typeof item === 'string' ? { name: item } : item
        ),
        previousSurgeries: medicalHistory.previousSurgeries.map(item => 
          typeof item === 'string' ? { name: item } : item
        ),
        immunizations: medicalHistory.immunizations.map(item => 
          typeof item === 'string' ? { name: item } : item
        )
      };

      await patientAPI.updateMedicalHistory(dataToSend);
      toast.success('Medical history updated successfully!');
      fetchMedicalHistory();
    } catch (error) {
      toast.error('Failed to update medical history');
      console.error('Update error:', error);
    } finally {
      setSaving(false);
    }
  };

  // Add item functions
  const addAllergy = () => {
    if (newAllergy.trim()) {
      setMedicalHistory({
        ...medicalHistory,
        allergies: [...medicalHistory.allergies, { name: newAllergy, severity: 'mild' }]
      });
      setNewAllergy('');
    }
  };

  const removeAllergy = (index) => {
    setMedicalHistory({
      ...medicalHistory,
      allergies: medicalHistory.allergies.filter((_, i) => i !== index)
    });
  };

  const addDisease = () => {
    if (newDisease.trim()) {
      setMedicalHistory({
        ...medicalHistory,
        chronicDiseases: [...medicalHistory.chronicDiseases, { name: newDisease, status: 'active' }]
      });
      setNewDisease('');
    }
  };

  const removeDisease = (index) => {
    setMedicalHistory({
      ...medicalHistory,
      chronicDiseases: medicalHistory.chronicDiseases.filter((_, i) => i !== index)
    });
  };

  const addMedication = () => {
    if (newMedication.trim()) {
      setMedicalHistory({
        ...medicalHistory,
        currentMedications: [...medicalHistory.currentMedications, { name: newMedication }]
      });
      setNewMedication('');
    }
  };

  const removeMedication = (index) => {
    setMedicalHistory({
      ...medicalHistory,
      currentMedications: medicalHistory.currentMedications.filter((_, i) => i !== index)
    });
  };

  const addSurgery = () => {
    if (newSurgery.trim()) {
      setMedicalHistory({
        ...medicalHistory,
        previousSurgeries: [...medicalHistory.previousSurgeries, { name: newSurgery }]
      });
      setNewSurgery('');
    }
  };

  const removeSurgery = (index) => {
    setMedicalHistory({
      ...medicalHistory,
      previousSurgeries: medicalHistory.previousSurgeries.filter((_, i) => i !== index)
    });
  };

  const addImmunization = () => {
    if (newImmunization.trim()) {
      setMedicalHistory({
        ...medicalHistory,
        immunizations: [...medicalHistory.immunizations, { name: newImmunization }]
      });
      setNewImmunization('');
    }
  };

  const removeImmunization = (index) => {
    setMedicalHistory({
      ...medicalHistory,
      immunizations: medicalHistory.immunizations.filter((_, i) => i !== index)
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Medical History</h1>
          <p className="text-gray-600 mt-2">Keep your medical records up to date</p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Blood Group */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Basic Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Blood Group
                </label>
                <select
                  value={medicalHistory.bloodGroup}
                  onChange={(e) => setMedicalHistory({...medicalHistory, bloodGroup: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select Blood Group</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
            </div>
          </div>

          {/* Vitals */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Vitals</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Height (cm)
                </label>
                <input
                  type="number"
                  value={medicalHistory.vitals.height}
                  onChange={(e) => setMedicalHistory({
                    ...medicalHistory,
                    vitals: {...medicalHistory.vitals, height: e.target.value}
                  })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="170"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  value={medicalHistory.vitals.weight}
                  onChange={(e) => setMedicalHistory({
                    ...medicalHistory,
                    vitals: {...medicalHistory.vitals, weight: e.target.value}
                  })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="70"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Blood Pressure
                </label>
                <input
                  type="text"
                  value={medicalHistory.vitals.bloodPressure}
                  onChange={(e) => setMedicalHistory({
                    ...medicalHistory,
                    vitals: {...medicalHistory.vitals, bloodPressure: e.target.value}
                  })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="120/80"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Heart Rate (bpm)
                </label>
                <input
                  type="number"
                  value={medicalHistory.vitals.heartRate}
                  onChange={(e) => setMedicalHistory({
                    ...medicalHistory,
                    vitals: {...medicalHistory.vitals, heartRate: e.target.value}
                  })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="72"
                />
              </div>
            </div>
          </div>

          {/* Allergies */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Allergies</h2>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newAllergy}
                onChange={(e) => setNewAllergy(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAllergy())}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Add allergy (e.g., Peanuts, Dust)"
              />
              <button
                type="button"
                onClick={addAllergy}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {medicalHistory.allergies.map((allergy, index) => (
                <span
                  key={index}
                  className="inline-flex items-center bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm"
                >
                  {allergy.name || allergy}
                  <button
                    type="button"
                    onClick={() => removeAllergy(index)}
                    className="ml-2 text-red-600 hover:text-red-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Chronic Diseases */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Chronic Diseases</h2>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newDisease}
                onChange={(e) => setNewDisease(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addDisease())}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Add disease (e.g., Diabetes, Hypertension)"
              />
              <button
                type="button"
                onClick={addDisease}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {medicalHistory.chronicDiseases.map((disease, index) => (
                <span
                  key={index}
                  className="inline-flex items-center bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm"
                >
                  {disease.name || disease}
                  <button
                    type="button"
                    onClick={() => removeDisease(index)}
                    className="ml-2 text-yellow-600 hover:text-yellow-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Current Medications */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Current Medications</h2>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newMedication}
                onChange={(e) => setNewMedication(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addMedication())}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Add medication (e.g., Aspirin 100mg)"
              />
              <button
                type="button"
                onClick={addMedication}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {medicalHistory.currentMedications.map((med, index) => (
                <span
                  key={index}
                  className="inline-flex items-center bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
                >
                  {med.name || med}
                  <button
                    type="button"
                    onClick={() => removeMedication(index)}
                    className="ml-2 text-blue-600 hover:text-blue-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Previous Surgeries */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Previous Surgeries</h2>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newSurgery}
                onChange={(e) => setNewSurgery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSurgery())}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Add surgery (e.g., Appendectomy)"
              />
              <button
                type="button"
                onClick={addSurgery}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {medicalHistory.previousSurgeries.map((surgery, index) => (
                <span
                  key={index}
                  className="inline-flex items-center bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm"
                >
                  {surgery.name || surgery}
                  <button
                    type="button"
                    onClick={() => removeSurgery(index)}
                    className="ml-2 text-purple-600 hover:text-purple-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Immunizations */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Immunizations</h2>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newImmunization}
                onChange={(e) => setNewImmunization(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addImmunization())}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Add immunization (e.g., COVID-19, Flu Shot)"
              />
              <button
                type="button"
                onClick={addImmunization}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {medicalHistory.immunizations.map((immunization, index) => (
                <span
                  key={index}
                  className="inline-flex items-center bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm"
                >
                  {immunization.name || immunization}
                  <button
                    type="button"
                    onClick={() => removeImmunization(index)}
                    className="ml-2 text-green-600 hover:text-green-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Lifestyle */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Lifestyle</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Smoking
                </label>
                <select
                  value={medicalHistory.lifestyle.smoking}
                  onChange={(e) => setMedicalHistory({
                    ...medicalHistory,
                    lifestyle: {...medicalHistory.lifestyle, smoking: e.target.value}
                  })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select</option>
                  <option value="never">Never</option>
                  <option value="former">Former</option>
                  <option value="current">Current</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Alcohol
                </label>
                <select
                  value={medicalHistory.lifestyle.alcohol}
                  onChange={(e) => setMedicalHistory({
                    ...medicalHistory,
                    lifestyle: {...medicalHistory.lifestyle, alcohol: e.target.value}
                  })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select</option>
                  <option value="never">Never</option>
                  <option value="occasional">Occasional</option>
                  <option value="regular">Regular</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Exercise
                </label>
                <select
                  value={medicalHistory.lifestyle.exercise}
                  onChange={(e) => setMedicalHistory({
                    ...medicalHistory,
                    lifestyle: {...medicalHistory.lifestyle, exercise: e.target.value}
                  })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select</option>
                  <option value="sedentary">Sedentary</option>
                  <option value="light">Light</option>
                  <option value="moderate">Moderate</option>
                  <option value="active">Active</option>
                </select>
              </div>
            </div>
          </div>

          {/* Family History */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Family History</h2>
            <textarea
              value={medicalHistory.familyHistory}
              onChange={(e) => setMedicalHistory({...medicalHistory, familyHistory: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              rows="4"
              placeholder="Enter any relevant family medical history..."
            />
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? 'Saving...' : 'Save Medical History'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MedicalHistory;