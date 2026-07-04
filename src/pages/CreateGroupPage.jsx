import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import InvestorLayout, { InvestorContext } from '../components/InvestorLayout';
import { submitPlotSubmission } from '../api/groups';

const LAND_REGISTRATION_STATUS_OPTIONS = [
  { value: 'titled', label: 'Titled (registered land)' },
  { value: 'leasehold', label: 'Leasehold' },
  { value: 'family_land', label: 'Family/inherited land (untitled)' },
  { value: 'pending_registration', label: 'Registration in progress' },
  { value: 'other', label: 'Other' },
];

const defaultForm = {
  name: '',
  description: '',
  max_members: '15',
  min_investment: '10000',
  building_cost: '300000',
  total_units: '10',
  plot_location: '',
  plot_size_sqm: '',
  land_registration_status: '',
  land_title_number: '',
  proposed_house_description: '',
  ownership_proof: null,
};

const CreateGroupPage = () => {
  const navigate = useNavigate();
  const { user, loadingUser } = useContext(InvestorContext);
  const [form, setForm] = useState(defaultForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!loadingUser && !user) {
      navigate('/auth?next=/groups/create', { replace: true });
    }
  }, [loadingUser, user, navigate]);

  const handleChange = (event) => {
    const { name, value, type, files } = event.target;
    setForm((prev) => ({ ...prev, [name]: type === 'file' ? (files && files[0]) || null : value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validate = () => {
    const next = {};
    const trimmedName = form.name.trim();
    const trimmedDescription = form.description.trim();
    const maxMembersValue = Number(form.max_members);
    const minInvestmentValue = Number(form.min_investment);
    const buildingCostValue = Number(form.building_cost);
    const totalUnitsValue = Number(form.total_units);
    const trimmedPlotLocation = form.plot_location.trim();
    const plotSizeValue = Number(form.plot_size_sqm);
    const trimmedHouseDescription = form.proposed_house_description.trim();

    if (!trimmedName) {
      next.name = 'Give your plot proposal a name.';
    } else if (trimmedName.length < 3) {
      next.name = 'Name must be at least 3 characters.';
    }

    if (!trimmedDescription) {
      next.description = 'Describe your mission to attract collaborators.';
    } else if (trimmedDescription.length < 10) {
      next.description = 'Description should be at least 10 characters.';
    }

    if (!Number.isFinite(maxMembersValue)) {
      next.max_members = 'Enter how many members you can host.';
    } else if (!Number.isInteger(maxMembersValue)) {
      next.max_members = 'Max members must be a whole number.';
    } else if (maxMembersValue < 3) {
      next.max_members = 'Aim for at least 3 members to keep the circle active.';
    } else if (maxMembersValue > 500) {
      next.max_members = 'Please keep the group below 500 members.';
    }

    if (!Number.isFinite(minInvestmentValue)) {
      next.min_investment = 'Provide a minimum commitment in RWF.';
    } else if (minInvestmentValue <= 0) {
      next.min_investment = 'Minimum commitment must be greater than zero.';
    }

    if (!Number.isFinite(buildingCostValue) || buildingCostValue <= 0) {
      next.building_cost = 'Estimate the total construction cost required.';
    }

    if (!Number.isFinite(totalUnitsValue) || !Number.isInteger(totalUnitsValue) || totalUnitsValue < 1) {
      next.total_units = 'Enter how many units/homes the building will have.';
    }

    if (!trimmedPlotLocation) {
      next.plot_location = 'Tell collaborators where the plot is located.';
    }

    if (!form.plot_size_sqm || !Number.isFinite(plotSizeValue) || plotSizeValue <= 0) {
      next.plot_size_sqm = 'Enter the plot size in square meters.';
    }

    if (!form.land_registration_status) {
      next.land_registration_status = "Select the plot's registration status.";
    }

    if (!trimmedHouseDescription) {
      next.proposed_house_description = 'Describe the house you want to build on this plot.';
    } else if (trimmedHouseDescription.length < 10) {
      next.proposed_house_description = 'Add a bit more detail (at least 10 characters).';
    }

    if (!form.ownership_proof) {
      next.ownership_proof = 'Attach a document proving this plot belongs to you.';
    }

    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validate();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setServerError(null);

    try {
      const payload = new FormData();
      payload.append('name', form.name.trim());
      payload.append('description', form.description.trim());
      payload.append('max_members', Number(form.max_members));
      payload.append('min_investment', Number(form.min_investment));
      payload.append('building_cost', Number(form.building_cost));
      payload.append('total_units', Number(form.total_units));
      payload.append('plot_location', form.plot_location.trim());
      payload.append('plot_size_sqm', Number(form.plot_size_sqm));
      payload.append('land_registration_status', form.land_registration_status);
      payload.append('land_title_number', form.land_title_number.trim());
      payload.append('proposed_house_description', form.proposed_house_description.trim());
      payload.append('ownership_proof', form.ownership_proof);
      await submitPlotSubmission(payload);
      setSubmitted(true);
    } catch (error) {
      const nextErrors = {};
      let general = error.message || 'Unable to submit your plot right now.';
      if (error.payload && typeof error.payload === 'object') {
        Object.entries(error.payload).forEach(([key, value]) => {
          const message = Array.isArray(value) ? value[0] : value;
          if (!message) {
            return;
          }
          if (key === 'non_field_errors' || key === 'detail') {
            general = message;
            return;
          }
          nextErrors[key] = message;
        });
      }
      setErrors(nextErrors);
      setServerError(general);
    } finally {
      setSubmitting(false);
    }
  };

  const parsedMaxMembers = Number(form.max_members);
  const parsedMinInvestment = Number(form.min_investment);
  const parsedBuildingCost = Number(form.building_cost);
  const parsedTotalUnits = Number(form.total_units);
  const parsedPlotSize = Number(form.plot_size_sqm);

  const isDisabled =
    submitting ||
    !form.name.trim() ||
    form.name.trim().length < 3 ||
    !form.description.trim() ||
    form.description.trim().length < 10 ||
    !Number.isFinite(parsedMaxMembers) ||
    parsedMaxMembers < 3 ||
    !Number.isFinite(parsedMinInvestment) ||
    parsedMinInvestment <= 0 ||
    !Number.isFinite(parsedBuildingCost) ||
    parsedBuildingCost <= 0 ||
    !Number.isFinite(parsedTotalUnits) ||
    parsedTotalUnits < 1 ||
    !form.plot_location.trim() ||
    !Number.isFinite(parsedPlotSize) ||
    parsedPlotSize <= 0 ||
    !form.land_registration_status ||
    !form.proposed_house_description.trim() ||
    form.proposed_house_description.trim().length < 10 ||
    !form.ownership_proof;

  if (submitted) {
    return (
      <InvestorLayout active="groups">
        <div className="mx-auto w-full max-w-2xl rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-card">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-700">Submitted for review</p>
          <h1 className="mt-3 text-2xl font-semibold text-slate-900">Thanks — your plot is being reviewed</h1>
          <p className="mt-3 text-sm text-slate-600">
            Our team verifies plot ownership, land status, and the proposed house before it goes live. Once approved, it will
            be listed publicly so other investors can request to join and help fund the construction.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/groups"
              className="rounded-pill bg-primary px-5 py-2 text-sm font-semibold text-white transition duration-150 ease-in-out hover:bg-primary/90"
            >
              Back to groups
            </Link>
            <button
              type="button"
              onClick={() => {
                setForm(defaultForm);
                setErrors({});
                setSubmitted(false);
              }}
              className="rounded-pill border border-emerald-300 px-5 py-2 text-sm font-semibold text-emerald-700 transition duration-150 ease-in-out hover:border-emerald-400"
            >
              Submit another plot
            </button>
          </div>
        </div>
      </InvestorLayout>
    );
  }

  return (
    <InvestorLayout active="groups">
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Have a plot?</p>
            <h1 className="mt-2 text-2xl font-semibold text-slate-900">Submit your plot for review</h1>
            <p className="mt-2 text-sm text-slate-600">
              If you own a plot and want collaborators to help fund and construct a house on it, tell us about it below. Our
              team reviews every submission before it's listed publicly.
            </p>
          </div>
          <Link
            to="/groups"
            className="inline-flex items-center gap-2 rounded-pill border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition duration-150 ease-in-out hover:border-primary/60 hover:text-primary"
          >
            <span aria-hidden="true">&larr;</span>
            Back to groups
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-8 w-full max-w-3xl rounded-3xl border border-slate-100 bg-white/95 p-6 shadow-card"
          noValidate
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-400">Plot proposal</p>
              <h2 className="mt-2 text-xl font-semibold text-slate-900">Tell us about your plot and your plan</h2>
              <p className="mt-1 text-sm text-slate-500">
                Once approved, this becomes the basis for a new investment group — the membership terms below apply once
                collaborators join.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/groups')}
              className="rounded-full p-2 text-slate-400 transition duration-150 ease-in-out hover:bg-slate-100 hover:text-slate-600"
            >
              <span aria-hidden="true" className="text-lg leading-none">&times;</span>
              <span className="sr-only">Close form</span>
            </button>
          </div>

          {serverError ? (
            <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
              {serverError}
            </div>
          ) : null}

          <div className="mt-6 space-y-5">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-name">
                Proposed group name
              </label>
              <input
                id="group-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Kimironko Family Plot"
                className={clsx(
                  'mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm font-medium text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                  errors.name
                    ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                )}
                maxLength={120}
                aria-invalid={Boolean(errors.name)}
                autoComplete="off"
              />
              {errors.name ? <p className="mt-1 text-xs text-rose-500">{errors.name}</p> : null}
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-description">
                Description
              </label>
              <textarea
                id="group-description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe your goals for this plot and the kind of collaborators you're looking for."
                className={clsx(
                  'mt-2 h-32 w-full rounded-2xl border bg-white px-4 py-3 text-sm text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                  errors.description
                    ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                )}
                minLength={10}
                maxLength={500}
                aria-invalid={Boolean(errors.description)}
              />
              {errors.description ? (
                <p className="mt-1 text-xs text-rose-500">{errors.description}</p>
              ) : (
                <p className="mt-1 text-xs text-slate-400">
                  Highlight your meeting cadence or the type of partners you are inviting.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Plot &amp; house details</p>
              <p className="mt-1 text-xs text-slate-500">
                Share what you already have so our review team and prospective collaborators know exactly what they would be
                building with you.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-plot-location">
                    Plot location
                  </label>
                  <input
                    id="group-plot-location"
                    name="plot_location"
                    value={form.plot_location}
                    onChange={handleChange}
                    placeholder="e.g. Kigali, Gasabo, Kimironko"
                    className={clsx(
                      'mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm font-medium text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                      errors.plot_location
                        ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                        : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                    )}
                    maxLength={255}
                    aria-invalid={Boolean(errors.plot_location)}
                    autoComplete="off"
                  />
                  {errors.plot_location ? <p className="mt-1 text-xs text-rose-500">{errors.plot_location}</p> : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-plot-size">
                      Plot size (m&sup2;)
                    </label>
                    <input
                      id="group-plot-size"
                      name="plot_size_sqm"
                      type="number"
                      min={1}
                      step="0.01"
                      inputMode="decimal"
                      value={form.plot_size_sqm}
                      onChange={handleChange}
                      placeholder="500"
                      className={clsx(
                        'mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                        errors.plot_size_sqm
                          ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                          : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                      )}
                      aria-invalid={Boolean(errors.plot_size_sqm)}
                    />
                    {errors.plot_size_sqm ? <p className="mt-1 text-xs text-rose-500">{errors.plot_size_sqm}</p> : null}
                  </div>
                  <div>
                    <label
                      className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                      htmlFor="group-land-registration-status"
                    >
                      Land registration status
                    </label>
                    <select
                      id="group-land-registration-status"
                      name="land_registration_status"
                      value={form.land_registration_status}
                      onChange={handleChange}
                      className={clsx(
                        'mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                        errors.land_registration_status
                          ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                          : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                      )}
                      aria-invalid={Boolean(errors.land_registration_status)}
                    >
                      <option value="" disabled>
                        Select status
                      </option>
                      {LAND_REGISTRATION_STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    {errors.land_registration_status ? (
                      <p className="mt-1 text-xs text-rose-500">{errors.land_registration_status}</p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-land-title-number">
                    Title deed / UPI number <span className="normal-case text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="group-land-title-number"
                    name="land_title_number"
                    value={form.land_title_number}
                    onChange={handleChange}
                    placeholder="Leave blank if not yet registered"
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 shadow-inner focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10"
                    maxLength={100}
                    autoComplete="off"
                  />
                </div>

                <div>
                  <label
                    className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                    htmlFor="group-proposed-house-description"
                  >
                    House to be constructed
                  </label>
                  <textarea
                    id="group-proposed-house-description"
                    name="proposed_house_description"
                    value={form.proposed_house_description}
                    onChange={handleChange}
                    placeholder="Describe the house or building you want to construct here: number of units, floors, style, amenities..."
                    className={clsx(
                      'mt-2 h-28 w-full rounded-2xl border bg-white px-4 py-3 text-sm text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                      errors.proposed_house_description
                        ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                        : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                    )}
                    maxLength={2000}
                    aria-invalid={Boolean(errors.proposed_house_description)}
                  />
                  {errors.proposed_house_description ? (
                    <p className="mt-1 text-xs text-rose-500">{errors.proposed_house_description}</p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">
                      You can attach architectural drawings once the plot is approved and a group exists.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-ownership-proof">
                    Proof of ownership
                  </label>
                  <input
                    id="group-ownership-proof"
                    name="ownership_proof"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleChange}
                    className={clsx(
                      'mt-2 w-full rounded-2xl border border-dashed bg-white px-4 py-3 text-sm text-slate-600 focus:outline-none focus:ring-2',
                      errors.ownership_proof
                        ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                        : 'border-slate-300 focus:border-primary focus:ring-primary/10'
                    )}
                    aria-invalid={Boolean(errors.ownership_proof)}
                  />
                  {errors.ownership_proof ? (
                    <p className="mt-1 text-xs text-rose-500">{errors.ownership_proof}</p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">
                      Title deed, sale agreement, or another document proving this plot is yours. PDF or image, up to 10MB.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Construction &amp; membership terms</p>
              <p className="mt-1 text-xs text-slate-500">
                These apply once your plot is approved and collaborators start joining.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-building-cost">
                    Construction cost required (RWF)
                  </label>
                  <input
                    id="group-building-cost"
                    name="building_cost"
                    type="number"
                    min={1}
                    step="1000"
                    inputMode="decimal"
                    value={form.building_cost}
                    onChange={handleChange}
                    placeholder="300000"
                    className={clsx(
                      'mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                      errors.building_cost
                        ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                        : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                    )}
                    aria-invalid={Boolean(errors.building_cost)}
                  />
                  {errors.building_cost ? (
                    <p className="mt-1 text-xs text-rose-500">{errors.building_cost}</p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">Total money needed to construct the proposed house.</p>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-total-units">
                    Number of units/homes
                  </label>
                  <input
                    id="group-total-units"
                    name="total_units"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={form.total_units}
                    onChange={handleChange}
                    placeholder="10"
                    className={clsx(
                      'mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                      errors.total_units
                        ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                        : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                    )}
                    aria-invalid={Boolean(errors.total_units)}
                  />
                  {errors.total_units ? <p className="mt-1 text-xs text-rose-500">{errors.total_units}</p> : null}
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-max-members">
                    Max members
                  </label>
                  <input
                    id="group-max-members"
                    name="max_members"
                    type="number"
                    min={3}
                    max={500}
                    inputMode="numeric"
                    value={form.max_members}
                    onChange={handleChange}
                    placeholder="15"
                    className={clsx(
                      'mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                      errors.max_members
                        ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                        : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                    )}
                    aria-invalid={Boolean(errors.max_members)}
                  />
                  {errors.max_members ? (
                    <p className="mt-1 text-xs text-rose-500">{errors.max_members}</p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">Aim for at least 3 investors to keep momentum.</p>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-min-investment">
                    Min investment (RWF)
                  </label>
                  <input
                    id="group-min-investment"
                    name="min_investment"
                    type="number"
                    min={100}
                    step="100"
                    inputMode="decimal"
                    value={form.min_investment}
                    onChange={handleChange}
                    placeholder="10000"
                    className={clsx(
                      'mt-2 w-full rounded-2xl border bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-inner focus:outline-none focus:ring-2',
                      errors.min_investment
                        ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                        : 'border-slate-200 focus:border-primary focus:ring-primary/10'
                    )}
                    aria-invalid={Boolean(errors.min_investment)}
                  />
                  {errors.min_investment ? (
                    <p className="mt-1 text-xs text-rose-500">{errors.min_investment}</p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">State the minimum ticket per investor.</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-end gap-3">
            <Link
              to="/groups"
              className="rounded-pill px-4 py-2 text-sm font-semibold text-slate-500 transition duration-150 ease-in-out hover:bg-slate-100"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isDisabled}
              className={clsx(
                'rounded-pill px-5 py-2 text-sm font-semibold text-white shadow-sm transition duration-150 ease-in-out',
                isDisabled ? 'cursor-not-allowed bg-primary/60' : 'bg-primary hover:bg-primary/90'
              )}
            >
              {submitting ? 'Submitting...' : 'Submit for review'}
            </button>
          </div>
        </form>

        <section className="mx-auto mt-8 grid gap-4 lg:grid-cols-3">
          <div className="rounded-3xl border border-primary/20 bg-primary/5 p-5 text-xs text-slate-600 shadow-card">
            <p className="text-sm font-semibold text-primary">Readiness checklist</p>
            <ul className="mt-3 space-y-2">
              <li>- Confirm you can prove ownership or legal claim to the plot.</li>
              <li>- Have an idea of the construction budget and unit count.</li>
              <li>- Be ready to answer follow-up questions from our review team.</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 text-xs text-slate-600 shadow-card">
            <p className="text-sm font-semibold text-slate-900">Why review first?</p>
            <p className="mt-2">
              Every plot is checked for legal standing and feasibility before it's shown to the community, so investors can
              trust every listing on Urban Evolution Group.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-100 bg-slate-50 p-5 text-xs text-slate-600">
            <p className="text-sm font-semibold text-slate-900">What happens next?</p>
            <ol className="mt-3 space-y-2">
              <li>1. Our team verifies your ownership proof, plot, and proposed house.</li>
              <li>2. Once approved, your group is created automatically and you become its admin.</li>
              <li>3. It's listed publicly so people can request to join and help fund construction.</li>
            </ol>
          </div>
        </section>
      </div>
    </InvestorLayout>
  );
};

export default CreateGroupPage;
