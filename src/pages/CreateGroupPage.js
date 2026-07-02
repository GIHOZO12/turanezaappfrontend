import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import InvestorLayout, { InvestorContext } from '../components/InvestorLayout';
import { createGroup } from '../api/groups';

const CREATOR_ROLES = new Set(['member', 'investor', 'aspiring', 'silver', 'gold', 'diamond', 'platinum']);
const TIER_BADGES = ['Aspiring', 'Silver', 'Gold', 'Diamond', 'Platinum'];

const defaultForm = {
  name: '',
  description: '',
  max_members: '15',
  min_investment: '10000',
};

const CreateGroupPage = () => {
  const navigate = useNavigate();
  const { user, loadingUser } = useContext(InvestorContext);
  const [form, setForm] = useState(defaultForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const roleLabel = useMemo(() => {
    if (!user?.role) {
      return 'investor';
    }
    return user.role.toLowerCase();
  }, [user?.role]);

  const canCreateGroup = useMemo(() => {
    if (!user?.role) {
      return false;
    }
    return CREATOR_ROLES.has(user.role.toLowerCase());
  }, [user?.role]);

  const creationLocked = Boolean(user) && !canCreateGroup;

  useEffect(() => {
    if (!loadingUser && !user) {
      navigate('/auth?next=/groups/create', { replace: true });
    }
  }, [loadingUser, user, navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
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

    if (!trimmedName) {
      next.name = 'Group name is required.';
    } else if (trimmedName.length < 3) {
      next.name = 'Group name must be at least 3 characters.';
    }

    if (!trimmedDescription) {
      next.description = 'Describe your mission to attract members.';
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
      next.min_investment = 'Provide a minimum commitment in $.';
    } else if (minInvestmentValue <= 0) {
      next.min_investment = 'Minimum commitment must be greater than zero.';
    }

    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (creationLocked) {
      setServerError('Only verified investor tiers can create a group. Contact support to upgrade your role.');
      return;
    }
    const validation = validate();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setServerError(null);

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        max_members: Number(form.max_members),
        min_investment: Number(form.min_investment),
      };
      const response = await createGroup(payload);
      if (response?.id) {
        navigate(`/groups/${response.id}`, { replace: true });
        return;
      }
      navigate('/groups', {
        replace: true,
        state: {
          feedback: {
            type: 'success',
            message: `Group "${response?.name || payload.name}" created successfully.`,
          },
        },
      });
    } catch (error) {
      const nextErrors = {};
      let general = error.message || 'Unable to create group right now.';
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

  const isDisabled =
    submitting ||
    creationLocked ||
    !form.name.trim() ||
    form.name.trim().length < 3 ||
    !form.description.trim() ||
    form.description.trim().length < 10 ||
    !Number.isFinite(parsedMaxMembers) ||
    parsedMaxMembers < 3 ||
    !Number.isFinite(parsedMinInvestment) ||
    parsedMinInvestment <= 0;

  return (
    <InvestorLayout active="groups">
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Create a new circle</p>
            <h1 className="mt-2 text-2xl font-semibold text-slate-900">Launch an investment group</h1>
            <p className="mt-2 text-sm text-slate-600">
              Investors on Aspiring, Silver, Gold, Diamond, Platinum, or investor tiers can host a group. You're currently
              logged in as a {roleLabel}.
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
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-400">Create new investment group</p>
              <h2 className="mt-2 text-xl font-semibold text-slate-900">Capture the thesis behind your circle</h2>
              <p className="mt-1 text-sm text-slate-500">
                Describe the investment focus, confirm how many members you plan to host, and share the minimum capital commitment per investor.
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

          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-slate-500">
            {TIER_BADGES.map((tier) => (
              <span key={tier} className="rounded-pill bg-slate-100 px-3 py-1">
                {tier}
              </span>
            ))}
          </div>

          {serverError ? (
            <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
              {serverError}
            </div>
          ) : null}

          {creationLocked ? (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Only verified investor tiers can create a group. Please reach out to the UEG team to upgrade your role or keep collaborating
              inside an existing circle.
            </div>
          ) : null}

          <div className="mt-6 space-y-5">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="group-name">
                Group name
              </label>
              <input
                id="group-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Metro Investors"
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
                placeholder="Describe your group's investment focus."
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
                  Highlight what you invest in, your meeting cadence, or the type of partners you are inviting.
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                    Min investment ($)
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
              {submitting ? 'Creating...' : 'Create group'}
            </button>
          </div>
        </form>

        <section className="mx-auto mt-8 grid gap-4 lg:grid-cols-3">
          <div className="rounded-3xl border border-primary/20 bg-primary/5 p-5 text-xs text-slate-600 shadow-card">
            <p className="text-sm font-semibold text-primary">Readiness checklist</p>
            <ul className="mt-3 space-y-2">
              <li>- Clarify the focus area so prospective investors know what they are joining.</li>
              <li>- Confirm how you will communicate updates (chat, calls, or shared docs).</li>
              <li>- Keep member capacity aligned with how much coordination time you can offer.</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 text-xs text-slate-600 shadow-card">
            <p className="text-sm font-semibold text-slate-900">Investor tier reminder</p>
            <p className="mt-2">
              Aspiring, Silver, Gold, Diamond, Platinum, and pro investors can spin up groups instantly. Upgrade requests can be sent to
              support@turaneza.rw if you need a higher tier.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-100 bg-slate-50 p-5 text-xs text-slate-600">
            <p className="text-sm font-semibold text-slate-900">What happens next?</p>
            <ol className="mt-3 space-y-2">
              <li>1. TURANEZA App reviews your submission and confirms onboarding steps.</li>
              <li>2. You can invite co-investors or keep the group private while you prep.</li>
              <li>3. Compliance activates the group and unlocks chat plus governance tools.</li>
            </ol>
          </div>
        </section>
      </div>
    </InvestorLayout>
  );
};

export default CreateGroupPage;
