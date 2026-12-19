import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  DEFAULT_LOCATION,
  PUROK_OPTIONS,
  generateCode,
  type AddressRecord,
  type BasicMedRecord,
  type EducationRecord,
  type HospitalizationRecord,
  type HouseholdRecord,
  type JobRecord,
  type MaintenanceRecord,
  type ResidentDetailBundle,
  type ResidentRecord,
  type VaccinationRecord,
} from '../types/survey';

type SurveyTab = 'personal' | 'address_work' | 'health';

interface ResidentSurveyModalProps {
  open: boolean;
  households: HouseholdRecord[];
  initialBundle?: ResidentDetailBundle | null;
  defaultHouseholdCode?: string | null;
  onClose: () => void;
  onSave: (bundle: {
    resident: Omit<ResidentRecord, 'id' | 'syncStatus' | 'surveyedAt' | 'syncedAt'>;
    address: Omit<AddressRecord, 'id' | 'residentCode'>;
    jobs: Array<Omit<JobRecord, 'id' | 'residentCode'>>;
    educations: Array<Omit<EducationRecord, 'id' | 'residentCode'>>;
    basicMed: Omit<BasicMedRecord, 'id' | 'resCode' | 'updatedAt'>;
    vaccinations: Array<Omit<VaccinationRecord, 'id' | 'resCode'>>;
    hospitalizations: Array<Omit<HospitalizationRecord, 'id' | 'resCode'>>;
    maintenances: Array<Omit<MaintenanceRecord, 'id' | 'resCode'>>;
  }) => Promise<void>;
}

const INPUT_CLS =
  'w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2DC] bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]';

export function ResidentSurveyModal({
  open,
  households,
  initialBundle,
  defaultHouseholdCode,
  onClose,
  onSave,
}: ResidentSurveyModalProps) {
  const [tab, setTab] = useState<SurveyTab>('personal');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Resident core fields
  const [code, setCode] = useState('');
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [sex, setSex] = useState('Male');
  const [bday, setBday] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [bloodType, setBloodType] = useState('Unknown');
  const [civilStatus, setCivilStatus] = useState('Single');
  const [citizenship, setCitizenship] = useState('Filipino');
  const [religion, setReligion] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherMaidenName, setMotherMaidenName] = useState('');
  const [educationalAttainment, setEducationalAttainment] = useState('');
  const [houseHoldCode, setHouseHoldCode] = useState('');
  const [resType, setResType] = useState('Resident');
  const [status, setStatus] = useState('Active');
  const [isPWD, setIsPWD] = useState(false);
  const [isIPMember, setIsIPMember] = useState(false);

  // Address fields
  const [bldgNo, setBldgNo] = useState('');
  const [streetPurok, setStreetPurok] = useState('Purok 1');
  const [barangay, setBarangay] = useState(DEFAULT_LOCATION.barangay);
  const [cityMunicipal, setCityMunicipal] = useState(DEFAULT_LOCATION.cityMunicipal);
  const [province, setProvince] = useState(DEFAULT_LOCATION.Province);

  // Jobs & Education
  const [jobs, setJobs] = useState<Array<Omit<JobRecord, 'id' | 'residentCode'>>>([]);
  const [educations, setEducations] = useState<Array<Omit<EducationRecord, 'id' | 'residentCode'>>>([]);

  // Health records
  const [allergies, setAllergies] = useState('None reported');
  const [chronicCondition, setChronicCondition] = useState('None reported');
  const [famMedHistory, setFamMedHistory] = useState('None reported');
  const [currentMedication, setCurrentMedication] = useState('None');
  const [vaccinations, setVaccinations] = useState<Array<Omit<VaccinationRecord, 'id' | 'resCode'>>>([]);
  const [hospitalizations, setHospitalizations] = useState<
    Array<Omit<HospitalizationRecord, 'id' | 'resCode'>>
  >([]);
  const [maintenances, setMaintenances] = useState<Array<Omit<MaintenanceRecord, 'id' | 'resCode'>>>([]);

  useEffect(() => {
    if (!open) return;
    setTab('personal');
    setFormError(null);
    if (initialBundle) {
      const r = initialBundle.resident;
      setCode(r.code);
      setFirstName(r.firstName);
      setMiddleName(r.middleName);
      setLastName(r.lastName);
      setSex(r.sex || 'Male');
      setBday(r.bday);
      setBirthPlace(r.birthPlace);
      setBloodType(r.bloodType || 'Unknown');
      setCivilStatus(r.civilStatus || 'Single');
      setCitizenship(r.citizenship || 'Filipino');
      setReligion(r.religion);
      setHeight(r.height);
      setWeight(r.weight);
      setFatherName(r.fatherName);
      setMotherMaidenName(r.motherMaidenName);
      setEducationalAttainment(r.educationalAttainment);
      setHouseHoldCode(r.houseHoldCode || '');
      setResType(r.resType || 'Resident');
      setStatus(r.status || 'Active');
      setIsPWD(Boolean(r.isPWD));
      setIsIPMember(Boolean(r.isIPMember));

      const a = initialBundle.address;
      setBldgNo(a?.bldg_no || '');
      setStreetPurok(a?.street_purok || 'Purok 1');
      setBarangay(a?.barangay || DEFAULT_LOCATION.barangay);
      setCityMunicipal(a?.cityMunicipal || DEFAULT_LOCATION.cityMunicipal);
      setProvince(a?.Province || DEFAULT_LOCATION.Province);

      setJobs(
        initialBundle.jobs.map(({ jobDescription, companyAgency, status: s, startedAt }) => ({
          jobDescription,
          companyAgency,
          status: s,
          startedAt,
        }))
      );
      setEducations(
        initialBundle.educations.map(({ level, schoolName, schoolAddress, yearGraduated }) => ({
          level,
          schoolName,
          schoolAddress,
          yearGraduated,
        }))
      );

      setAllergies(initialBundle.basicMed?.allergies || 'None reported');
      setChronicCondition(initialBundle.basicMed?.chronicCondition || 'None reported');
      setFamMedHistory(initialBundle.basicMed?.famMedHistory || 'None reported');
      setCurrentMedication(initialBundle.basicMed?.currentMedication || 'None');
      setVaccinations(
        initialBundle.vaccinations.map(({ dateVaccinated, vaccine, dose, administeredBy }) => ({
          dateVaccinated,
          vaccine,
          dose,
          administeredBy,
        }))
      );
      setHospitalizations(
        initialBundle.hospitalizations.map(({ dateAdmit, dateRelease, hospitalName, diagnosis }) => ({
          dateAdmit,
          dateRelease,
          hospitalName,
          diagnosis,
        }))
      );
      setMaintenances(
        initialBundle.maintenances.map(({ medicine, medicationFor, dosage, status: s }) => ({
          medicine,
          medicationFor,
          dosage,
          status: s,
        }))
      );
    } else {
      setCode(generateCode('RES'));
      setFirstName('');
      setMiddleName('');
      setLastName('');
      setSex('Male');
      setBday('');
      setBirthPlace('');
      setBloodType('Unknown');
      setCivilStatus('Single');
      setCitizenship('Filipino');
      setReligion('');
      setHeight('');
      setWeight('');
      setFatherName('');
      setMotherMaidenName('');
      setEducationalAttainment('');
      setHouseHoldCode(defaultHouseholdCode || '');
      setResType('Resident');
      setStatus('Active');
      setIsPWD(false);
      setIsIPMember(false);

      setBldgNo('');
      setStreetPurok('Purok 1');
      setBarangay(DEFAULT_LOCATION.barangay);
      setCityMunicipal(DEFAULT_LOCATION.cityMunicipal);
      setProvince(DEFAULT_LOCATION.Province);
      setJobs([]);
      setEducations([]);
      setAllergies('None reported');
      setChronicCondition('None reported');
      setFamMedHistory('None reported');
      setCurrentMedication('None');
      setVaccinations([]);
      setHospitalizations([]);
      setMaintenances([]);
    }
  }, [open, initialBundle, defaultHouseholdCode]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!firstName.trim() || !lastName.trim() || !bday) {
      setTab('personal');
      setFormError('First name, last name, and birthdate are required.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        resident: {
          code,
          firstName,
          middleName,
          lastName,
          sex,
          bday,
          birthPlace,
          bloodType,
          civilStatus,
          citizenship,
          religion,
          height,
          weight,
          fatherName,
          motherMaidenName,
          educationalAttainment,
          houseHoldCode: houseHoldCode || null,
          status,
          isPWD: isPWD ? 1 : 0,
          isIPMember: isIPMember ? 1 : 0,
          resType,
          photoFile: initialBundle?.resident.photoFile ?? null,
        },
        address: {
          bldg_no: bldgNo,
          street_purok: streetPurok,
          barangay,
          cityMunicipal,
          Province: province,
          status: 'Current',
          recordedAt: new Date().toISOString().slice(0, 10),
        },
        jobs,
        educations,
        basicMed: {
          allergies,
          chronicCondition,
          famMedHistory,
          currentMedication,
        },
        vaccinations,
        hospitalizations,
        maintenances,
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save resident survey.');
    } finally {
      setSaving(false);
    }
  };

  const handleHouseholdPick = (selectedCode: string) => {
    setHouseHoldCode(selectedCode);
    const hh = households.find((h) => h.code === selectedCode);
    if (hh && !initialBundle && !lastName.trim()) {
      setLastName(hh.lastName);
    }
    if (hh && !initialBundle && !bldgNo.trim()) {
      const matchedPurok = PUROK_OPTIONS.find((p) =>
        hh.address.toLowerCase().includes(p.toLowerCase())
      );
      if (matchedPurok) setStreetPurok(matchedPurok);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="resident-modal-title"
        className="relative z-10 w-full sm:max-w-2xl h-[94vh] sm:h-auto sm:max-h-[90vh] bg-white rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-xl"
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#CBD2DC]" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between">
          <div>
            <h2 id="resident-modal-title" className="font-display font-bold text-lg text-[#111827]">
              {initialBundle ? 'Edit Resident Survey' : 'New Resident Survey'}
            </h2>
            <p className="font-mono-data text-xs text-[#6B7280]">{code}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#4B5563] hover:bg-[#F3F4F6] cursor-pointer"
            aria-label="Close survey form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Survey Tabs */}
        <div className="px-5 py-2.5 border-b border-[#E2E6EC] bg-[#F6F7F9]">
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#E7EBF0] rounded-xl">
            {(
              [
                ['personal', 'Personal'],
                ['address_work', 'Address & Work'],
                ['health', 'Health'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === key
                    ? 'bg-white text-[#0F5C5E] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {tab === 'personal' && (
              <>
                <div>
                  <label htmlFor="res-hh" className="block text-xs font-semibold text-[#374151] mb-1">
                    Assign Household (optional)
                  </label>
                  <select
                    id="res-hh"
                    value={houseHoldCode}
                    onChange={(e) => handleHouseholdPick(e.target.value)}
                    className={INPUT_CLS}
                  >
                    <option value="">No household linked yet</option>
                    {households.map((hh) => (
                      <option key={hh.code} value={hh.code}>
                        {hh.lastName} Household ({hh.code}) — {hh.address}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="res-fn" className="block text-xs font-semibold text-[#374151] mb-1">
                      First Name *
                    </label>
                    <input
                      id="res-fn"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Juan"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="res-mn" className="block text-xs font-semibold text-[#374151] mb-1">
                      Middle Name
                    </label>
                    <input
                      id="res-mn"
                      type="text"
                      value={middleName}
                      onChange={(e) => setMiddleName(e.target.value)}
                      placeholder="Reyes"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="res-ln" className="block text-xs font-semibold text-[#374151] mb-1">
                      Last Name *
                    </label>
                    <input
                      id="res-ln"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Dela Cruz"
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="res-sex" className="block text-xs font-semibold text-[#374151] mb-1">
                      Sex *
                    </label>
                    <select id="res-sex" value={sex} onChange={(e) => setSex(e.target.value)} className={INPUT_CLS}>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="res-bday" className="block text-xs font-semibold text-[#374151] mb-1">
                      Birthdate *
                    </label>
                    <input
                      id="res-bday"
                      type="date"
                      required
                      value={bday}
                      onChange={(e) => setBday(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label htmlFor="res-civil" className="block text-xs font-semibold text-[#374151] mb-1">
                      Civil Status
                    </label>
                    <select
                      id="res-civil"
                      value={civilStatus}
                      onChange={(e) => setCivilStatus(e.target.value)}
                      className={INPUT_CLS}
                    >
                      <option value="Single">Single</option>
                      <option value="Married">Married</option>
                      <option value="Widowed">Widowed</option>
                      <option value="Separated">Separated</option>
                      <option value="Live-in">Live-in</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="res-bp" className="block text-xs font-semibold text-[#374151] mb-1">
                      Birth Place
                    </label>
                    <input
                      id="res-bp"
                      type="text"
                      value={birthPlace}
                      onChange={(e) => setBirthPlace(e.target.value)}
                      placeholder="Calauan, Laguna"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="res-edu" className="block text-xs font-semibold text-[#374151] mb-1">
                      Highest Educational Attainment
                    </label>
                    <select
                      id="res-edu"
                      value={educationalAttainment}
                      onChange={(e) => setEducationalAttainment(e.target.value)}
                      className={INPUT_CLS}
                    >
                      <option value="">Select level</option>
                      <option value="No Formal Schooling">No Formal Schooling</option>
                      <option value="Elementary Level">Elementary Level</option>
                      <option value="Elementary Graduate">Elementary Graduate</option>
                      <option value="High School Level">High School Level</option>
                      <option value="High School Graduate">High School Graduate</option>
                      <option value="Vocational / TESDA">Vocational / TESDA</option>
                      <option value="College Level">College Level</option>
                      <option value="College Graduate">College Graduate</option>
                      <option value="Post-Graduate">Post-Graduate</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="res-blood" className="block text-xs font-semibold text-[#374151] mb-1">
                      Blood Type
                    </label>
                    <select
                      id="res-blood"
                      value={bloodType}
                      onChange={(e) => setBloodType(e.target.value)}
                      className={INPUT_CLS}
                    >
                      {['Unknown', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="res-height" className="block text-xs font-semibold text-[#374151] mb-1">
                      Height
                    </label>
                    <input
                      id="res-height"
                      type="text"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="168 cm"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="res-weight" className="block text-xs font-semibold text-[#374151] mb-1">
                      Weight
                    </label>
                    <input
                      id="res-weight"
                      type="text"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="64 kg"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="res-cit" className="block text-xs font-semibold text-[#374151] mb-1">
                      Citizenship
                    </label>
                    <input
                      id="res-cit"
                      type="text"
                      value={citizenship}
                      onChange={(e) => setCitizenship(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="res-rel" className="block text-xs font-semibold text-[#374151] mb-1">
                      Religion
                    </label>
                    <input
                      id="res-rel"
                      type="text"
                      value={religion}
                      onChange={(e) => setReligion(e.target.value)}
                      placeholder="Roman Catholic"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="res-type" className="block text-xs font-semibold text-[#374151] mb-1">
                      Resident Type
                    </label>
                    <select
                      id="res-type"
                      value={resType}
                      onChange={(e) => setResType(e.target.value)}
                      className={INPUT_CLS}
                    >
                      <option value="Resident">Resident</option>
                      <option value="Transient">Transient</option>
                      <option value="Tenant">Tenant</option>
                      <option value="OFW">OFW</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="res-status" className="block text-xs font-semibold text-[#374151] mb-1">
                      Status
                    </label>
                    <select
                      id="res-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className={INPUT_CLS}
                    >
                      <option value="Active">Active</option>
                      <option value="Transferred">Transferred</option>
                      <option value="Deceased">Deceased</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="res-father" className="block text-xs font-semibold text-[#374151] mb-1">
                      Father&apos;s Name
                    </label>
                    <input
                      id="res-father"
                      type="text"
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="res-mother" className="block text-xs font-semibold text-[#374151] mb-1">
                      Mother&apos;s Maiden Name
                    </label>
                    <input
                      id="res-mother"
                      type="text"
                      value={motherMaidenName}
                      onChange={(e) => setMotherMaidenName(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <label className="min-h-[46px] px-3.5 rounded-xl border border-[#E2E6EC] flex items-center gap-3 cursor-pointer hover:bg-[#F6F7F9]">
                    <input
                      type="checkbox"
                      checked={isPWD}
                      onChange={(e) => setIsPWD(e.target.checked)}
                      className="w-4 h-4 accent-[#0F5C5E]"
                    />
                    <span className="text-sm font-medium text-[#111827]">PWD Member</span>
                  </label>
                  <label className="min-h-[46px] px-3.5 rounded-xl border border-[#E2E6EC] flex items-center gap-3 cursor-pointer hover:bg-[#F6F7F9]">
                    <input
                      type="checkbox"
                      checked={isIPMember}
                      onChange={(e) => setIsIPMember(e.target.checked)}
                      className="w-4 h-4 accent-[#0F5C5E]"
                    />
                    <span className="text-sm font-medium text-[#111827]">IP Member</span>
                  </label>
                </div>
              </>
            )}

            {tab === 'address_work' && (
              <>
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#111827]">Current Address</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="addr-bldg" className="block text-xs font-semibold text-[#374151] mb-1">
                        Building / House No.
                      </label>
                      <input
                        id="addr-bldg"
                        type="text"
                        value={bldgNo}
                        onChange={(e) => setBldgNo(e.target.value)}
                        placeholder="No. 14"
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label htmlFor="addr-purok" className="block text-xs font-semibold text-[#374151] mb-1">
                        Street / Purok
                      </label>
                      <input
                        id="addr-purok"
                        list="purok-list"
                        type="text"
                        value={streetPurok}
                        onChange={(e) => setStreetPurok(e.target.value)}
                        placeholder="Purok 1"
                        className={INPUT_CLS}
                      />
                      <datalist id="purok-list">
                        {PUROK_OPTIONS.map((p) => (
                          <option key={p} value={p} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="addr-brgy" className="block text-xs font-semibold text-[#374151] mb-1">
                        Barangay
                      </label>
                      <input
                        id="addr-brgy"
                        type="text"
                        value={barangay}
                        onChange={(e) => setBarangay(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label htmlFor="addr-city" className="block text-xs font-semibold text-[#374151] mb-1">
                        City / Municipality
                      </label>
                      <input
                        id="addr-city"
                        type="text"
                        value={cityMunicipal}
                        onChange={(e) => setCityMunicipal(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label htmlFor="addr-prov" className="block text-xs font-semibold text-[#374151] mb-1">
                        Province
                      </label>
                      <input
                        id="addr-prov"
                        type="text"
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                </div>

                {/* Jobs */}
                <div className="pt-4 border-t border-[#E2E6EC] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111827]">Occupation & Employment</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setJobs((prev) => [
                          ...prev,
                          { jobDescription: '', companyAgency: '', status: 'Current', startedAt: '' },
                        ])
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-[#EEF5F5] text-[#0F5C5E] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Job
                    </button>
                  </div>
                  {jobs.length === 0 ? (
                    <p className="text-xs text-[#6B7280]">No employment records added yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {jobs.map((job, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-[#F6F7F9] space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#4B5563]">Job {idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => setJobs((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-xs text-[#B91C1C] flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              placeholder="Job description / role"
                              value={job.jobDescription}
                              onChange={(e) =>
                                setJobs((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, jobDescription: e.target.value } : row
                                  )
                                )
                              }
                              className={INPUT_CLS}
                            />
                            <input
                              type="text"
                              placeholder="Company / Agency"
                              value={job.companyAgency}
                              onChange={(e) =>
                                setJobs((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, companyAgency: e.target.value } : row
                                  )
                                )
                              }
                              className={INPUT_CLS}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2.5">
                            <select
                              value={job.status}
                              onChange={(e) =>
                                setJobs((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, status: e.target.value } : row
                                  )
                                )
                              }
                              className={INPUT_CLS}
                            >
                              <option value="Current">Current</option>
                              <option value="Previous">Previous</option>
                            </select>
                            <input
                              type="date"
                              value={job.startedAt}
                              onChange={(e) =>
                                setJobs((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, startedAt: e.target.value } : row
                                  )
                                )
                              }
                              className={INPUT_CLS}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Education History */}
                <div className="pt-4 border-t border-[#E2E6EC] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111827]">Education History</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setEducations((prev) => [
                          ...prev,
                          { level: 'College', schoolName: '', schoolAddress: '', yearGraduated: '' },
                        ])
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-[#EEF5F5] text-[#0F5C5E] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add School
                    </button>
                  </div>
                  {educations.length === 0 ? (
                    <p className="text-xs text-[#6B7280]">No education entries added yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {educations.map((edu, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-[#F6F7F9] space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#4B5563]">School {idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => setEducations((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-xs text-[#B91C1C] flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <select
                              value={edu.level}
                              onChange={(e) =>
                                setEducations((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, level: e.target.value } : row
                                  )
                                )
                              }
                              className={INPUT_CLS}
                            >
                              <option value="Elementary">Elementary</option>
                              <option value="High School">High School</option>
                              <option value="Senior High">Senior High</option>
                              <option value="Vocational">Vocational</option>
                              <option value="College">College</option>
                              <option value="Post-Graduate">Post-Graduate</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Year graduated"
                              value={edu.yearGraduated}
                              onChange={(e) =>
                                setEducations((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, yearGraduated: e.target.value } : row
                                  )
                                )
                              }
                              className={INPUT_CLS}
                            />
                          </div>
                          <input
                            type="text"
                            placeholder="School name"
                            value={edu.schoolName}
                            onChange={(e) =>
                              setEducations((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, schoolName: e.target.value } : row
                                )
                              )
                            }
                            className={INPUT_CLS}
                          />
                          <input
                            type="text"
                            placeholder="School address"
                            value={edu.schoolAddress}
                            onChange={(e) =>
                              setEducations((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, schoolAddress: e.target.value } : row
                                )
                              )
                            }
                            className={INPUT_CLS}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'health' && (
              <>
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#111827]">Basic Medical Profile</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="med-allergy" className="block text-xs font-semibold text-[#374151] mb-1">
                        Allergies
                      </label>
                      <input
                        id="med-allergy"
                        type="text"
                        value={allergies}
                        onChange={(e) => setAllergies(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label htmlFor="med-chronic" className="block text-xs font-semibold text-[#374151] mb-1">
                        Chronic Conditions
                      </label>
                      <input
                        id="med-chronic"
                        type="text"
                        value={chronicCondition}
                        onChange={(e) => setChronicCondition(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label htmlFor="med-fam" className="block text-xs font-semibold text-[#374151] mb-1">
                        Family Medical History
                      </label>
                      <input
                        id="med-fam"
                        type="text"
                        value={famMedHistory}
                        onChange={(e) => setFamMedHistory(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label htmlFor="med-curr" className="block text-xs font-semibold text-[#374151] mb-1">
                        Current Medication
                      </label>
                      <input
                        id="med-curr"
                        type="text"
                        value={currentMedication}
                        onChange={(e) => setCurrentMedication(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                </div>

                {/* Vaccinations */}
                <div className="pt-4 border-t border-[#E2E6EC] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111827]">Vaccination History</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setVaccinations((prev) => [
                          ...prev,
                          {
                            dateVaccinated: new Date().toISOString().slice(0, 10),
                            vaccine: '',
                            dose: '1st Dose',
                            administeredBy: 'Barangay Health Center',
                          },
                        ])
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-[#EEF5F5] text-[#0F5C5E] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Vaccine
                    </button>
                  </div>
                  {vaccinations.map((v, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#F6F7F9] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#4B5563]">Record {idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => setVaccinations((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-xs text-[#B91C1C] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder="Vaccine name"
                          value={v.vaccine}
                          onChange={(e) =>
                            setVaccinations((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, vaccine: e.target.value } : row))
                            )
                          }
                          className={INPUT_CLS}
                        />
                        <input
                          type="date"
                          value={v.dateVaccinated}
                          onChange={(e) =>
                            setVaccinations((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, dateVaccinated: e.target.value } : row
                              )
                            )
                          }
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          placeholder="Dose (e.g. 1st Dose)"
                          value={v.dose}
                          onChange={(e) =>
                            setVaccinations((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, dose: e.target.value } : row))
                            )
                          }
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          placeholder="Administered by"
                          value={v.administeredBy}
                          onChange={(e) =>
                            setVaccinations((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, administeredBy: e.target.value } : row
                              )
                            )
                          }
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Maintenance */}
                <div className="pt-4 border-t border-[#E2E6EC] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111827]">Maintenance Medications</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setMaintenances((prev) => [
                          ...prev,
                          { medicine: '', medicationFor: '', dosage: '', status: 'Active' },
                        ])
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-[#EEF5F5] text-[#0F5C5E] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Medicine
                    </button>
                  </div>
                  {maintenances.map((m, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#F6F7F9] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#4B5563]">Medicine {idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => setMaintenances((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-xs text-[#B91C1C] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          placeholder="Medicine name"
                          value={m.medicine}
                          onChange={(e) =>
                            setMaintenances((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, medicine: e.target.value } : row))
                            )
                          }
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          placeholder="For condition"
                          value={m.medicationFor}
                          onChange={(e) =>
                            setMaintenances((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, medicationFor: e.target.value } : row
                              )
                            )
                          }
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          placeholder="Dosage"
                          value={m.dosage}
                          onChange={(e) =>
                            setMaintenances((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, dosage: e.target.value } : row))
                            )
                          }
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Hospitalizations */}
                <div className="pt-4 border-t border-[#E2E6EC] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111827]">Hospitalization History</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setHospitalizations((prev) => [
                          ...prev,
                          { dateAdmit: '', dateRelease: '', hospitalName: '', diagnosis: '' },
                        ])
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-[#EEF5F5] text-[#0F5C5E] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Admission
                    </button>
                  </div>
                  {hospitalizations.map((h, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#F6F7F9] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#4B5563]">Admission {idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => setHospitalizations((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-xs text-[#B91C1C] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder="Hospital name"
                          value={h.hospitalName}
                          onChange={(e) =>
                            setHospitalizations((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, hospitalName: e.target.value } : row
                              )
                            )
                          }
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          placeholder="Diagnosis"
                          value={h.diagnosis}
                          onChange={(e) =>
                            setHospitalizations((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, diagnosis: e.target.value } : row
                              )
                            )
                          }
                          className={INPUT_CLS}
                        />
                        <input
                          type="date"
                          value={h.dateAdmit}
                          onChange={(e) =>
                            setHospitalizations((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, dateAdmit: e.target.value } : row
                              )
                            )
                          }
                          className={INPUT_CLS}
                        />
                        <input
                          type="date"
                          value={h.dateRelease}
                          onChange={(e) =>
                            setHospitalizations((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, dateRelease: e.target.value } : row
                              )
                            )
                          }
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {formError && (
              <div className="flex items-start gap-2 text-sm text-[#B91C1C]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}
          </div>

          <div className="px-5 py-3.5 pb-safe border-t border-[#E2E6EC] bg-white flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] px-4 rounded-xl border border-[#CBD2DC] bg-white text-sm font-semibold text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.5] min-h-[46px] px-5 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold hover:bg-[#0B4648] disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {initialBundle ? 'Save Changes' : 'Save Resident Survey'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
