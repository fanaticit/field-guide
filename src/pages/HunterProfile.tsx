// ─────────────────────────────────────────────────────────────
// HunterProfile — a hunter's public page (/profile/<user id>): their profile
// image, speed runs and what they have shared. Shows the Hunter ID, not the username or
// Google name and photo.
// ─────────────────────────────────────────────────────────────
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from '../i18n/router';
import { ArrowUp, Pencil, Settings, User } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { hunterLabel, isUserId } from '../lib/hunterId';
import { useAuthStore } from '../store/authStore';
import { useProfileImage } from '../hooks/useProfileImage';
import { useArmoryBuilds, useMonsterLookup } from '../hooks/useArmoryBuilds';
import { ArmoryBuildCard } from '../components/armory/ArmoryBuildCard';
import NotFoundView from '../components/seo/NotFoundView';
import ProfileRuns, { RunMedals, useProfileRuns } from '../components/runs/ProfileRuns';
import UsernameForm from '../components/profile/UsernameForm';
import { useT } from '../i18n/useT';

interface SharedSet {
  id: string;
  title: string;
  total_points: number;
  upvotes: number;
}

function useSharedSets(authorId: string) {
  return useQuery({
    // Starts with the Visage set key, so sharing or deleting a set refreshes this list too
    queryKey: ['mho_visage_builds', 'author', authorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mho_visage_builds')
        .select('id, title, total_points, upvotes')
        .eq('author_id', authorId)
        .eq('is_published', true)
        .order('upvotes', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as SharedSet[];
    },
  });
}

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  const t = useT();
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold uppercase tracking-wide text-white">
        {t(title)}
        {count ? <span className="ml-2 text-sm text-mh-slate-400">{count}</span> : null}
      </h2>
      {children}
    </section>
  );
}

const Note = ({ children }: { children: ReactNode }) => <p className="text-sm text-mh-slate-400">{children}</p>;

/** Only on the hunter's own page: other visitors see the Hunter ID instead. */
function MyUsername() {
  const t = useT();
  const username = useAuthStore((s) => s.profile?.username);
  const [editing, setEditing] = useState(false);
  if (!username) return null;
  if (editing) {
    return (
      <div className="max-w-sm">
        <UsernameForm initial={username} cancelLabel={t('Cancel')} onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mh-slate-400">
      <p>
        {t('Your username is')}{' '}<strong className="text-mh-slate-100">{t(username)}</strong>{t('. Other hunters see it on what you share, not on this page.')}
      </p>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="inline-flex items-center gap-1.5 py-1 font-semibold text-mh-gold-400 underline-offset-2 hover:underline"
      >
        <Pencil size={13} />{' '}{t('Change username')}
      </button>
    </div>
  );
}

function Hunter({ userId }: { userId: string }) {
  const t = useT();
  const isMe = useAuthStore((s) => s.user?.id === userId);
  const image = useProfileImage(userId);
  const builds = useArmoryBuilds(userId);
  const sets = useSharedSets(userId);
  const runs = useProfileRuns(userId);
  const { monsterMap } = useMonsterLookup();

  if (image.isLoading) return <p className="p-10 text-center text-sm text-mh-slate-400">{t('Loading profile…')}</p>;
  if (!image.isError && !image.exists) return <NotFoundView message="There’s no hunter with this ID. The link may be wrong." />;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 pb-10 pt-5 lg:px-6 lg:pt-7">
      <header className="flex flex-wrap items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-mh-gold-500/60 bg-mh-slate-800">
          {image.iconUrl ? (
            <img src={image.iconUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <User size={28} className="text-mh-slate-500" />
          )}
        </div>
        <h1 className="font-display text-xl font-bold text-white sm:text-2xl">{t(hunterLabel(userId))}</h1>
        <RunMedals list={runs.list} />
        {isMe && (
          <Link
            to="/settings"
            className="ml-auto inline-flex items-center gap-2 rounded-lg border border-mh-slate-700 bg-mh-slate-800 px-3.5 py-2 text-xs font-semibold text-mh-slate-300 transition-colors hover:bg-mh-slate-700"
          >
            <Settings size={14} />{' '}{t('Edit profile')}
          </Link>
        )}
      </header>

      {isMe && <MyUsername />}

      {image.isError ? (
        <Note>{t('The profile image couldn’t be loaded. Refresh the page to try again.')}</Note>
      ) : image.cardUrl ? (
        <img
          src={image.cardUrl}
          alt={t('In-game profile')}
          width={1200}
          height={600}
          className="h-auto w-full rounded-xl border border-mh-slate-700"
        />
      ) : (
        <Note>{isMe ? t('You haven’t added a profile image yet. Add one in Settings.') : t('This hunter hasn’t added a profile image yet.')}</Note>
      )}

      <Section title={t('Speed runs')} count={runs.list.length}>
        {runs.isError ? (
          <Note>{t('The speed runs couldn’t be loaded. Refresh the page to try again.')}</Note>
        ) : runs.isLoading ? (
          <Note>{t('Loading speed runs…')}</Note>
        ) : runs.list.length ? (
          <ProfileRuns list={runs.list} />
        ) : (
          <Note>
            {t('No speed runs yet.')}{' '}
            {isMe && <Link to="/speed-runs" className="font-semibold text-mh-gold-400 hover:underline">{t('Add your first run')}</Link>}
          </Note>
        )}
      </Section>

      <Section title={t('Shared builds')} count={builds.data?.length}>
        {builds.isError ? (
          <Note>{t('The builds couldn’t be loaded. Refresh the page to try again.')}</Note>
        ) : builds.isLoading ? (
          <Note>{t('Loading builds…')}</Note>
        ) : builds.data?.length ? (
          <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {builds.data.map((build) => (
              <ArmoryBuildCard key={build.id} build={build} monsterMap={monsterMap} hideAuthor />
            ))}
          </div>
        ) : (
          <Note>{t('No shared builds yet.')}</Note>
        )}
      </Section>

      <Section title={t('Shared Visage sets')} count={sets.data?.length}>
        {sets.isError ? (
          <Note>{t('The Visage sets couldn’t be loaded. Refresh the page to try again.')}</Note>
        ) : sets.isLoading ? (
          <Note>{t('Loading Visage sets…')}</Note>
        ) : sets.data?.length ? (
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {sets.data.map((set) => (
              <li key={set.id}>
                <Link to={`/gallery/set/${set.id}`} className="mho-panel mho-panel-interactive flex items-center gap-3 px-3 py-2.5">
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-mh-slate-100">{t(set.title)}</span>
                  <span className="shrink-0 text-xs text-mh-slate-400">{set.total_points}{' '}{t('pts')}</span>
                  <span className="flex shrink-0 items-center gap-0.5 text-xs font-bold text-rarity-3" title={t('Upvotes')}>
                    <ArrowUp size={12} /> {set.upvotes}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Note>{t('No shared Visage sets yet.')}</Note>
        )}
      </Section>
    </div>
  );
}

export default function HunterProfile() {
  const { userId } = useParams();
  if (!isUserId(userId)) return <NotFoundView message="There’s no hunter with this ID. The link may be wrong." />;
  // IDs are stored in lower case; the key starts afresh when moving between profiles
  const id = userId.toLowerCase();
  return <Hunter key={id} userId={id} />;
}
