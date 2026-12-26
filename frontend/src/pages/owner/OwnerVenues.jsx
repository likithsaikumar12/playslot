import { useEffect, useState } from "react";
import { Plus, Pencil, Trophy, X, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/error";

import {
  getOwnerVenues,
  createVenue,
  updateVenue,
  activateVenue,
  deactivateVenue,
} from "../../api/ownerApi";

const sports = [
  "CRICKET",
  "FOOTBALL",
  "BADMINTON",
  "TENNIS",
  "BASKETBALL",
  "VOLLEYBALL",
  "PICKLEBALL",
  "MULTI_SPORT",
  "OTHER",
];

const initialForm = {
  name: "",
  description: "",
  address: "",
  city: "",
  sportType: "BADMINTON",
  pricePerHour: "",
  imageUrl: "",
};

export default function OwnerVenues() {
  const { user } = useAuth();

  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingId, setChangingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  const allowed = user?.approved && user?.enabled;

  async function loadVenues() {
    try {
      const data = await getOwnerVenues();
      setVenues(data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (allowed) {
      loadVenues();
    } else {
      setLoading(false);
    }
  }, [allowed]);

  function handleChange(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm(initialForm);
    setShowForm(true);
  }

  function openEditForm(venue) {
    setEditingId(venue.id);

    setForm({
      name: venue.name,
      description: venue.description || "",
      address: venue.address,
      city: venue.city,
      sportType: venue.sportType,
      pricePerHour: venue.pricePerHour,
      imageUrl: venue.imageUrl || "",
    });

    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const price = Number(form.pricePerHour);

    if (!Number.isFinite(price) || price <= 0) {
      toast.error("Enter a valid hourly price");
      return;
    }

    setSaving(true);

    const payload = {
      ...form,
      name: form.name.trim(),
      city: form.city.trim(),
      address: form.address.trim(),
      pricePerHour: price,
    };

    try {
      if (editingId !== null) {
        await updateVenue(editingId, payload);
        toast.success("Venue updated successfully");
      } else {
        await createVenue(payload);
        toast.success("Venue added successfully");
      }

      closeForm();
      await loadVenues();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(venue) {
    const action = venue.active ? "deactivate" : "activate";

    if (!window.confirm(`Do you want to ${action} this venue?`)) {
      return;
    }

    setChangingId(venue.id);

    try {
      if (venue.active) {
        await deactivateVenue(venue.id);
        toast.success("Venue deactivated");
      } else {
        await activateVenue(venue.id);
        toast.success("Venue activated");
      }

      await loadVenues();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setChangingId(null);
    }
  }

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-green-700";

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-5 py-10 min-h-[75vh]">

        <Link
          to="/owner/dashboard"
          className="inline-flex items-center gap-2 text-gray-600 mb-6"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {!allowed ? (
          <div className="bg-white rounded-xl p-10 text-center border">
            <h2 className="text-xl font-bold">
              Account unavailable
            </h2>
            <p className="text-gray-500 mt-2">
              Your account must be active and approved.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
              <div>
                <p className="text-green-700 font-semibold text-sm">
                  PLAYSLOT BUSINESS
                </p>

                <h1 className="text-3xl font-bold mt-2">
                  Manage Venues
                </h1>

                <p className="text-gray-500 mt-2">
                  Add and manage your sports facilities.
                </p>
              </div>

              <button
                onClick={openAddForm}
                className="flex items-center gap-2 bg-green-900 text-white px-5 py-3 rounded-xl"
              >
                <Plus size={20} />
                Add Venue
              </button>
            </div>

            {/* Statistics */}

            <div className="grid grid-cols-3 gap-4 mb-8">
              {[
                ["Total Venues", venues.length],
                ["Active", venues.filter((v) => v.active).length],
                ["Inactive", venues.filter((v) => !v.active).length],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="bg-white border border-gray-200 rounded-xl p-5"
                >
                  <p className="text-sm text-gray-500">
                    {label}
                  </p>

                  <h2 className="text-3xl font-bold mt-2">
                    {value}
                  </h2>
                </div>
              ))}
            </div>

            {/* Venue List */}

            {loading ? (
              <Loader />
            ) : venues.length === 0 ? (
              <div className="bg-white border rounded-xl text-center p-12">
                <Trophy className="mx-auto text-gray-400 mb-4" size={45} />

                <h2 className="text-xl font-bold">
                  No venues added
                </h2>

                <p className="text-gray-500 my-3">
                  Add your first sports venue to get started.
                </p>

                <button
                  onClick={openAddForm}
                  className="bg-green-900 text-white px-5 py-3 rounded-lg"
                >
                  Add First Venue
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {venues.map((venue) => (
                  <div
                    key={venue.id}
                    className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm"
                  >
                    <div className="h-48 bg-green-950 relative flex items-center justify-center">
                      <Trophy size={48} className="text-green-300" />

                      {venue.imageUrl && (
                        <img
                          src={venue.imageUrl}
                          alt={venue.name}
                          className="absolute inset-0 w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      )}

                      <span
                        className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold ${
                          venue.active
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {venue.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="p-5">
                      <p className="text-xs font-semibold text-green-700">
                        {venue.sportType.replaceAll("_", " ")}
                      </p>

                      <h2 className="text-xl font-bold mt-2">
                        {venue.name}
                      </h2>

                      <p className="text-gray-500 text-sm mt-2">
                        {venue.address}, {venue.city}
                      </p>

                      <p className="text-gray-600 text-sm mt-3 line-clamp-2">
                        {venue.description}
                      </p>

                      <p className="text-xl font-bold mt-4">
                        ₹{venue.pricePerHour}
                        <span className="text-sm text-gray-500 font-normal">
                          {" "}/ hour
                        </span>
                      </p>

                      <div className="flex gap-3 mt-5 border-t pt-4">
                        <button
                          onClick={() => openEditForm(venue)}
                          className="flex-1 flex justify-center items-center gap-2 border rounded-lg py-2 hover:bg-gray-100"
                        >
                          <Pencil size={16} />
                          Edit
                        </button>

                        <button
                          disabled={changingId !== null}
                          onClick={() => toggleStatus(venue)}
                          className={`flex-1 rounded-lg py-2 disabled:opacity-50 ${
                            venue.active
                              ? "bg-red-50 text-red-700"
                              : "bg-green-100 text-green-800"
                          }`}
                        >
                          {changingId === venue.id
                            ? "Updating..."
                            : venue.active
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add / Edit Form */}

            {showForm && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">

                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold">
                      {editingId !== null ? "Edit Venue" : "Add New Venue"}
                    </h2>

                    <button disabled={saving} onClick={closeForm}>
                      <X size={24} />
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">

                    <div>
                      <label className="block mb-2 font-medium">
                        Venue Name
                      </label>
                      <input
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        className={inputClass}
                        required
                      />
                    </div>

                    <div>
                      <label className="block mb-2 font-medium">
                        Description
                      </label>
                      <textarea
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        className={inputClass}
                        rows={3}
                      />
                    </div>

                    <div>
                      <label className="block mb-2 font-medium">
                        Address
                      </label>
                      <input
                        name="address"
                        value={form.address}
                        onChange={handleChange}
                        className={inputClass}
                        required
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block mb-2 font-medium">
                          City
                        </label>
                        <input
                          name="city"
                          value={form.city}
                          onChange={handleChange}
                          className={inputClass}
                          required
                        />
                      </div>

                      <div>
                        <label className="block mb-2 font-medium">
                          Sport
                        </label>
                        <select
                          name="sportType"
                          value={form.sportType}
                          onChange={handleChange}
                          className={inputClass}
                        >
                          {sports.map((sport) => (
                            <option key={sport} value={sport}>
                              {sport.replaceAll("_", " ")}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block mb-2 font-medium">
                        Base Price Per Hour (₹)
                      </label>
                      <input
                        type="number"
                        name="pricePerHour"
                        min="0.01"
                        step="0.01"
                        value={form.pricePerHour}
                        onChange={handleChange}
                        className={inputClass}
                        required
                      />
                    </div>

                    <div>
                      <label className="block mb-2 font-medium">
                        Image URL
                      </label>
                      <input
                        type="url"
                        name="imageUrl"
                        value={form.imageUrl}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="https://example.com/venue.jpg"
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={closeForm}
                        className="flex-1 border rounded-lg py-3"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 bg-green-900 text-white rounded-lg py-3 disabled:opacity-50"
                      >
                        {saving
                          ? "Saving..."
                          : editingId !== null
                          ? "Save Changes"
                          : "Create Venue"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}