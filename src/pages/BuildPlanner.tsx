import { Save, Copy, ArrowLeft, ThumbsUp, RotateCcw, CheckCircle2, Package, Globe, Video, ExternalLink, ScanLine, Film } from 'lucide-react';
import { getYouTubeEmbedUrl } from '../lib/youtube';
import { useEffect, useState, useRef } from 'react';
import { useFitBar } from '../hooks/useFitBar';
import { useParams, useNavigate, useLocation, Link } from '../i18n/router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { useBuildPlannerStore } from '../store/buildPlannerStore';
import { useUIStore } from '../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../config/themes';
import { HeroBuddySelector } from '../components/build-planner/HeroBuddySelector';
import { EquipmentSelector } from '../components/build-planner/EquipmentSelector';
import { VisageSelector } from '../components/build-planner/VisageSelector';
import { SkillSummaryPanel } from '../components/build-planner/SkillSummaryPanel';
import { ExportBuildImageButton } from '../components/build-planner/ExportBuildImageButton';
import { AddBuildToChallengesButton } from '../components/build-planner/AddBuildToChallengesButton';
import { LoadoutScanModal, type LoadoutScanMode } from '../components/build-planner/LoadoutScanModal';
import { buildWasSaved } from '../lib/runInvite';
import { clearBuildDraft } from '../store/buildDraftCookie';
import { supabase } from '../lib/supabase';
import { useSkillCatalogLoader } from '../hooks/useSkillCatalog';
import { normalizeVisageRow } from '../data/schemas/visage';
import { getWeaponMaxName, type DBWeapon } from '../data/schemas/weapon';
import { useT } from '../i18n/useT';

export default function BuildPlanner() {
  const t = useT();
  const { user } = useAuthStore();
  const theme = useUIStore((s) => s.sectionThemes['/armory'] ?? DEFAULT_SECTION_THEMES['/armory']);
  const store = useBuildPlannerStore();
  const { buildId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const titleInputRef = useRef<HTMLInputElement>(null);
  const headerBarRef = useFitBar<HTMLDivElement>();
  useSkillCatalogLoader();

  const [isLoading, setIsLoading] = useState(!!buildId);
  const [hasUpvoted, setHasUpvoted] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [isUpvoteAnimating, setIsUpvoteAnimating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isJustSaved, setIsJustSaved] = useState(false);
  /** The loadout scan window (screenshots or a video of the game's Adventurer screens) */
  const [scanMode, setScanMode] = useState<LoadoutScanMode | null>(null);

  // Selection Feedback Toast
  const [selectionFeedback, setSelectionFeedback] = useState<string | null>(null);
  const feedbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const triggerFeedback = (message: string) => {
    if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    setSelectionFeedback(message);
    feedbackTimeoutRef.current = setTimeout(() => {
      setSelectionFeedback(null);
    }, 2200);
  };

  useEffect(() => {
    if (location.state?.sentVisages) {
      triggerFeedback('Equipped Visage Set from Gallery!');
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Track previous selections for feedback
  const prevSelectionsRef = useRef({
    adv: store.adventurer?.id,
    buddy: store.buddy?.id,
    wep: store.weapon?.id,
    helm: store.helm?.id,
    chest: store.chest?.id,
    gloves: store.gloves?.id,
    waist: store.waist?.id,
    greaves: store.greaves?.id,
    coreVisage: store.coreVisage?.id,
  });

  useEffect(() => {
    const prev = prevSelectionsRef.current;
    if (store.adventurer && store.adventurer.id !== prev.adv) {
      triggerFeedback(`Equipped Adventurer: ${store.adventurer.name}`);
    } else if (store.buddy && store.buddy.id !== prev.buddy) {
      triggerFeedback(`Equipped Buddy: ${store.buddy.name}`);
    } else if (store.weapon && store.weapon.id !== prev.wep) {
      triggerFeedback(`Equipped Weapon: ${getWeaponMaxName(store.weapon as DBWeapon)}`);
    } else if (store.helm && store.helm.id !== prev.helm) {
      triggerFeedback(`Equipped Helm: ${store.helm.set_name || 'Helm'}`);
    } else if (store.chest && store.chest.id !== prev.chest) {
      triggerFeedback(`Equipped Chest: ${store.chest.set_name || 'Chest'}`);
    } else if (store.gloves && store.gloves.id !== prev.gloves) {
      triggerFeedback(`Equipped Gloves: ${store.gloves.set_name || 'Gloves'}`);
    } else if (store.waist && store.waist.id !== prev.waist) {
      triggerFeedback(`Equipped Waist: ${store.waist.set_name || 'Waist'}`);
    } else if (store.greaves && store.greaves.id !== prev.greaves) {
      triggerFeedback(`Equipped Greaves: ${store.greaves.set_name || 'Greaves'}`);
    } else if (store.coreVisage && store.coreVisage.id !== prev.coreVisage) {
      triggerFeedback(`Equipped Core Visage: ${store.coreVisage.name}`);
    }

    prevSelectionsRef.current = {
      adv: store.adventurer?.id,
      buddy: store.buddy?.id,
      wep: store.weapon?.id,
      helm: store.helm?.id,
      chest: store.chest?.id,
      gloves: store.gloves?.id,
      waist: store.waist?.id,
      greaves: store.greaves?.id,
      coreVisage: store.coreVisage?.id,
    };
  }, [
    store.adventurer,
    store.buddy,
    store.weapon,
    store.helm,
    store.chest,
    store.gloves,
    store.waist,
    store.greaves,
    store.coreVisage,
  ]);

  // Check if current user/device already upvoted this build
  useEffect(() => {
    if (store.buildId) {
      const voted = localStorage.getItem(`mho_build_upvoted_${store.buildId}`) === 'true';
      setHasUpvoted(voted);
    } else {
      setHasUpvoted(false);
    }
  }, [store.buildId]);

  // Load build if buildId is present
  useEffect(() => {
    if (!buildId) {
      // If we navigate from /armory/planner/123 to /armory/planner, reset the store
      if (store.buildId) store.resetBuild();
      return;
    }

    async function fetchBuild() {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('mho_builds')
          .select(`
            *,
            adventurer:adventurers(*),
            weapon_type:weapon_types(*),
            weapon:weapons(*),
            helm:armour_pieces!mho_builds_helm_piece_id_fkey(*),
            chest:armour_pieces!mho_builds_chest_piece_id_fkey(*),
            gloves:armour_pieces!mho_builds_gloves_piece_id_fkey(*),
            waist:armour_pieces!mho_builds_waist_piece_id_fkey(*),
            greaves:armour_pieces!mho_builds_greaves_piece_id_fkey(*),
            buddy:buddies(*),
            coreVisage:visages!mho_builds_core_visage_id_fkey(*, monster:monsters(icon))
          `)
          .eq('id', buildId)
          .single();

        if (error) throw error;
        if (data) {
          store.resetBuild();
          store.setBuildId(data.id);
          store.setTitle(data.title || '');
          
          let desc = data.description || '';
          let role = 'main';
          if (/<!-- role:support -->/.test(desc)) {
            role = 'support';
            desc = desc.replace(/(?:\r?\n\r?\n)?<!-- role:support -->/, '');
          }
          let savedInks: Record<string, string> = {};
          const inkMatch = desc.match(/(?:\r?\n\r?\n)?<!-- inks:(.*?) -->/);
          if (inkMatch) {
            try {
              savedInks = JSON.parse(inkMatch[1]);
              desc = desc.replace(inkMatch[0], '');
            } catch (e) {
              console.error('Failed to parse saved inks', e);
            }
          }
          let loadedExceptions: string[] = [];
          if (Array.isArray(data.build_exceptions)) {
            loadedExceptions = data.build_exceptions;
          }
          const exceptionsMatch = desc.match(/(?:\r?\n\r?\n)?<!-- exceptions:(.*?) -->/);
          if (exceptionsMatch) {
            try {
              const parsed = JSON.parse(exceptionsMatch[1]);
              if (Array.isArray(parsed) && loadedExceptions.length === 0) {
                loadedExceptions = parsed;
              }
              desc = desc.replace(exceptionsMatch[0], '');
            } catch (e) {
              console.error('Failed to parse saved exceptions', e);
            }
          }
          let loadedTacticalRole: 'Assault' | 'Disrupter' | 'Support' | null = (data as any).tactical_role || null;
          const classMatch = desc.match(/(?:\r?\n\r?\n)?<!-- class:(.*?) -->/);
          if (classMatch) {
            const parsedRole = classMatch[1].trim();
            if (['Assault', 'Disrupter', 'Disruptor', 'Support'].includes(parsedRole)) {
              if (!loadedTacticalRole) {
                loadedTacticalRole = (parsedRole === 'Disruptor' ? 'Disrupter' : parsedRole) as any;
              }
            }
            desc = desc.replace(classMatch[0], '');
          }
          store.setBuildExceptions(loadedExceptions);
          store.setDescription(desc);
          store.setYoutubeUrl(data.youtube_url || '');
          store.setBuildRole(role as 'main' | 'support');
          
          store.setAuthorId(data.author_id);
          store.setIsPublished(data.is_published);
          store.setUpvotes(data.upvotes || 0);
          
          if (data.adventurer) {
            store.setAdventurer(data.adventurer as any);
            if (loadedTacticalRole) {
              store.setTacticalRole(loadedTacticalRole);
            }
          } else if (loadedTacticalRole) {
            store.setTacticalRole(loadedTacticalRole);
          }
          if (data.weapon_type) store.setWeaponType(data.weapon_type as any);
          if (data.weapon) store.setWeapon(data.weapon as any);
          
          if (data.helm) store.setArmour('helm', data.helm as any);
          if (data.chest) store.setArmour('chest', data.chest as any);
          if (data.gloves) store.setArmour('gloves', data.gloves as any);
          if (data.waist) store.setArmour('waist', data.waist as any);
          if (data.greaves) store.setArmour('greaves', data.greaves as any);
          
          if (data.buddy) store.setBuddy(data.buddy as any);
          
          if (data.coreVisage) store.setVisage('core', normalizeVisageRow(data.coreVisage as any) as any);
          // Slots 2–5 are an ink and points (any card of that ink and cost)
          const row = data as Record<string, any>;
          ([2, 3, 4, 5] as const).forEach((slot) => {
            const ink = row[`visage_${slot}_ink_type`] as string | null;
            const pts = row[`visage_${slot}_points`] as number | null;
            if (ink && pts) store.setSupportSlot(slot, ink, pts);
          });
          // The Core's ink: its column, or (older builds) the inks saved in the description
          const coreInk = (row.core_ink_type as string | null) || savedInks.core;
          if (data.coreVisage && coreInk) store.setSlotInkType('core', coreInk);
        }
      } catch (err: any) {
        console.error('Failed to load build:', err);
        alert('Failed to load build. It may have been deleted or is private.');
        navigate('/armory/planner');
      } finally {
        setIsLoading(false);
      }
    }

    if (buildId !== store.buildId) {
      fetchBuild();
    } else {
      setIsLoading(false);
    }
  }, [buildId]);

  const handleSaveBuild = async (asNew = false) => {
    if (!user) {
      alert('Please sign in to save a build.');
      return;
    }
    if (!store.title.trim()) {
      alert('Please enter a title for your build.');
      titleInputRef.current?.focus();
      return;
    }
    if (!store.adventurer) {
      alert('Please select an adventurer.');
      return;
    }
    if (store.adventurer.is_default && !store.weaponType) {
      alert('Please select a weapon type for the default adventurer.');
      return;
    }

    let finalDesc = store.description.trim();
    if (store.buildRole === 'support') {
      finalDesc += '\n\n<!-- role:support -->';
    }
    const activeInks = Object.entries(store.selectedInkTypes).reduce((acc, [k, v]) => {
      if (v) acc[k] = v;
      return acc;
    }, {} as Record<string, string>);
    if (Object.keys(activeInks).length > 0) {
      finalDesc += `\n\n<!-- inks:${JSON.stringify(activeInks)} -->`;
    }
    if (store.buildExceptions.length > 0) {
      finalDesc += `\n\n<!-- exceptions:${JSON.stringify(store.buildExceptions)} -->`;
    }
    const currentTacticalRole = store.tacticalRole || (store.adventurer?.role === 'Disruptor' ? 'Disrupter' : store.adventurer?.role) || 'Assault';
    finalDesc += `\n\n<!-- class:${currentTacticalRole} -->`;

    const buildData: any = {
      author_id: user.id,
      title: store.title.trim(),
      description: finalDesc || null,
      adventurer_id: store.adventurer.id,
      tactical_role: currentTacticalRole,
      weapon_type_id: store.adventurer.is_default ? store.weaponType?.id : store.adventurer.allowed_weapon_types?.[0],
      weapon_id: store.weapon?.id || null,
      helm_piece_id: store.helm?.id || null,
      chest_piece_id: store.chest?.id || null,
      gloves_piece_id: store.gloves?.id || null,
      waist_piece_id: store.waist?.id || null,
      greaves_piece_id: store.greaves?.id || null,
      buddy_id: store.buddy?.id || null,
      core_visage_id: store.coreVisage?.id || null,
      // Slots 2–5 hold no card: just the ink and points
      visage_2_id: null,
      visage_3_id: null,
      visage_4_id: null,
      visage_5_id: null,
      core_ink_type: store.coreVisage ? store.selectedInkTypes.core || store.coreVisage.ink_types?.[0] || null : null,
      ...Object.fromEntries(([2, 3, 4, 5] as const).flatMap((slot) => {
        const e = store.supportSlots[String(slot) as '2'];
        return [[`visage_${slot}_ink_type`, e?.ink ?? null], [`visage_${slot}_points`, e?.points ?? null]];
      })),
      youtube_url: store.youtubeUrl.trim() || null,
      build_exceptions: store.buildExceptions,
      is_published: true, // Auto-publish for now
    };

    const executeSave = async (dataPayload: any) => {
      if (store.buildId && !asNew) {
        const { error } = await supabase.from('mho_builds').update(dataPayload).eq('id', store.buildId);
        if (error) throw error;
        return { isUpdate: true };
      } else {
        const { data, error } = await supabase.from('mho_builds').insert(dataPayload).select('id').single();
        if (error) throw error;
        return { isUpdate: false, newId: data.id };
      }
    };

    setIsSaving(true);
    try {
      let saveRes;
      try {
        saveRes = await executeSave(buildData);
      } catch (saveErr: any) {
        // If column tactical_role or build_exceptions does not exist yet on Supabase, retry without them
        const isColumnMissing = (col: string) =>
          saveErr?.message?.includes(col) || saveErr?.code === '42703' || saveErr?.code === 'PGRST204';
        if (isColumnMissing('tactical_role') || isColumnMissing('build_exceptions')) {
          const fallbackData = { ...buildData };
          if (isColumnMissing('tactical_role') || saveErr?.message?.includes('tactical_role')) {
            delete fallbackData.tactical_role;
          }
          if (isColumnMissing('build_exceptions') || saveErr?.message?.includes('build_exceptions')) {
            delete fallbackData.build_exceptions;
          }
          // If error was generic 42703 / PGRST204 without specific column name, strip both safely
          if (!saveErr?.message?.includes('tactical_role') && !saveErr?.message?.includes('build_exceptions')) {
            delete fallbackData.tactical_role;
            delete fallbackData.build_exceptions;
          }
          saveRes = await executeSave(fallbackData);
        } else {
          throw saveErr;
        }
      }

      if (saveRes.isUpdate) {
        queryClient.invalidateQueries({ queryKey: ['mho_builds_list'] });
        setIsJustSaved(true);
        triggerFeedback('Changes saved successfully!');
        setTimeout(() => setIsJustSaved(false), 2500);
      } else if (saveRes.newId) {
        clearBuildDraft();
        store.setBuildId(saveRes.newId);
        store.setAuthorId(user.id);
        store.setUpvotes(0);
        queryClient.invalidateQueries({ queryKey: ['mho_builds_list'] });
        setIsJustSaved(true);
        triggerFeedback('Build created and saved!');
        setTimeout(() => setIsJustSaved(false), 2500);
        navigate(`/armory/planner/${saveRes.newId}`, { replace: true });
        buildWasSaved({ id: saveRes.newId, title: buildData.title });
      }
    } catch (err: any) {
      console.error(err);
      alert(`Failed to save build: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpvote = async () => {
    if (!store.buildId || hasUpvoted || isVoting) return;

    setIsVoting(true);
    setIsUpvoteAnimating(true);
    try {
      const { error } = await supabase.rpc('vote_on_mho_build', {
        p_build_id: store.buildId,
        p_vote_type: 'up',
      });
      if (error) throw error;

      store.setUpvotes(store.upvotes + 1);
      setHasUpvoted(true);
      localStorage.setItem(`mho_build_upvoted_${store.buildId}`, 'true');
      queryClient.invalidateQueries({ queryKey: ['mho_builds_list'] });
      triggerFeedback('Upvoted build! +1');
    } catch (err: any) {
      console.error('Failed to upvote build:', err);
      alert('Failed to register upvote. Please try again.');
    } finally {
      setIsVoting(false);
      setTimeout(() => setIsUpvoteAnimating(false), 1200);
    }
  };

  const handleClone = () => {
    const currentTitle = store.title.trim();
    const clonedTitle = currentTitle.startsWith('Clone - ')
      ? currentTitle
      : `Clone - ${currentTitle || 'Untitled Build'}`;
    store.setTitle(clonedTitle);
    store.setBuildId(null);
    store.setAuthorId(user?.id || null);
    store.setUpvotes(0);
    setHasUpvoted(false);
    navigate('/armory/planner', { replace: true });
    triggerFeedback('Cloned build. Edit title & save when ready!');
    setTimeout(() => {
      if (titleInputRef.current) {
        titleInputRef.current.focus();
        titleInputRef.current.select();
      }
    }, 80);
  };

  const handleClearStartNew = () => {
    store.resetBuild();
    setHasUpvoted(false);
    navigate('/armory/planner', { replace: true });
    triggerFeedback('Started new build. Enter a title to begin!');
    setTimeout(() => {
      if (titleInputRef.current) {
        titleInputRef.current.focus();
      }
    }, 80);
  };

  const isAuthor = user && store.author_id === user.id;
  const isSavedBuild = !!store.buildId;
  // A new build with nothing picked yet: the scan is offered up front
  const isEmptyBuild =
    !isSavedBuild &&
    !store.weapon &&
    !store.helm &&
    !store.chest &&
    !store.gloves &&
    !store.waist &&
    !store.greaves &&
    !store.buddy &&
    !store.coreVisage;



  if (isLoading) {
    return <div className="p-8 text-center text-[var(--text-secondary)]">{t('Loading build...')}</div>;
  }

  return (
    <div data-rarity-theme={theme} className="section-theme flex flex-col gap-4 p-4 lg:p-6 max-w-[1600px] mx-auto w-full">
      
      {/* 1. Very Top Row: Back (left), title (centre), action buttons (right). The row stays on one
          line: as it narrows the button labels drop to icons with tooltips, then the title text
          (hooks/useFitBar.ts). */}
      <div className="mho-panel mho-card-rarity relative z-20 px-3 sm:px-5 py-3 shadow-xl">
        <div ref={headerBarRef} className="fit-bar gap-x-3 gap-y-2">
        {/* Left: Back to Community Collections */}
        <Link
          to="/armory"
          className="btn-mho-panel group whitespace-nowrap !px-2.5 sm:!px-3 !py-1.5 !text-xs"
          data-tip="Back to Community Collections"
          data-tip-label="Community Collections"
          aria-label={t('Back to Community Collections')}
        >
          <ArrowLeft size={14} className="text-[var(--text-secondary)] group-hover:text-white transition-colors" />
          <span className="fit-label-minor">{t('Community Collections')}</span>
        </Link>

        {/* Centre: Build Planner title */}
        <div className="flex flex-1 items-center justify-center">
          <h1 className="inline-flex items-center gap-2 font-display text-sm sm:text-lg font-bold tracking-wide text-white uppercase whitespace-nowrap" title={t('Build Planner')}>
            <img
              src="/img/ui/Equipment%20Icon.png"
              alt=""
              draggable={false}
              className="h-8 w-8 sm:h-10 sm:w-10 shrink-0 object-contain"
            />
            <span className="fit-title-text">{t('Build Planner')}</span>
          </h1>
        </div>

        {/* Right: action buttons */}
        <div className="fit-bar__actions flex items-center gap-1.5 sm:gap-2 justify-end">
          {/* Upvote Button (only if saved build) */}
          {isSavedBuild && (
            <button
              type="button"
              onClick={handleUpvote}
              disabled={hasUpvoted || isVoting}
              className={`relative whitespace-nowrap text-xs sm:text-sm py-1.5 px-2.5 sm:px-3 rounded-lg flex items-center gap-1.5 transition-all font-medium border shadow-sm ${
                hasUpvoted
                  ? 'bg-[var(--bg-superior)] text-[var(--theme-accent)] border-[var(--border-active)] cursor-default'
                  : 'bg-black/30 hover:bg-white/10 text-white border-[var(--border-subtle)] hover:border-[var(--theme-accent)] active:scale-95 cursor-pointer'
              }`}
              data-tip={hasUpvoted ? 'You have upvoted this build' : 'Upvote this build'}
              data-tip-label={hasUpvoted ? 'Upvoted' : 'Upvote'}
              aria-label={hasUpvoted ? 'Upvoted' : 'Upvote'}
            >
              {isUpvoteAnimating && (
                <span className="absolute -top-3.5 right-1 text-xs font-black text-amber-300 pointer-events-none animate-bounce drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]">
                  +1
                </span>
              )}
              <ThumbsUp
                size={14}
                className={`transition-transform duration-300 ${
                  isUpvoteAnimating ? 'scale-125 rotate-[-12deg]' : ''
                } ${hasUpvoted ? 'text-amber-400 fill-amber-400/40' : 'text-[var(--text-secondary)]'}`}
              />
              <span className="fit-label-minor">{hasUpvoted ? 'Upvoted' : 'Upvote'}</span>
              <span
                className={`rounded px-1.5 py-0.2 text-[11px] font-bold transition-all duration-300 ${
                  isUpvoteAnimating ? 'scale-125 text-amber-200 bg-amber-500/40' : ''
                } ${
                  hasUpvoted
                    ? 'bg-amber-500/25 text-amber-200 border border-amber-500/40'
                    : 'bg-black/30 text-[var(--rarity-rare)] border border-[var(--border-subtle)]'
                }`}
              >
                {store.upvotes}
              </span>
            </button>
          )}

          {/* Save Changes / Save Build (only if creator or unsaved draft) */}
          {(!isSavedBuild || isAuthor) && (
            <button
              type="button"
              onClick={() => handleSaveBuild(false)}
              disabled={isSaving}
              className={`whitespace-nowrap text-xs sm:text-sm py-1.5 px-2.5 sm:px-3.5 flex items-center gap-1.5 rounded-lg font-bold transition-all shadow-sm ${
                isJustSaved
                  ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.3)] scale-105'
                  : 'btn-mho-gold !px-2.5 sm:!px-3.5 !py-1.5 !text-xs sm:!text-sm'
              }`}
              data-tip={isSavedBuild ? 'Save your changes to this build' : 'Save this build to your collection'}
              data-tip-label={isSavedBuild ? 'Save Changes' : 'Save Build'}
              aria-label={isSavedBuild ? t('Save Changes') : t('Save Build')}
            >
              {isJustSaved ? (
                <CheckCircle2 size={14} className="text-emerald-400 animate-pulse" />
              ) : (
                <Save size={14} />
              )}
              <span className="fit-label">
                {isJustSaved ? t('Saved!') : isSavedBuild ? t('Save Changes') : t('Save Build')}
              </span>
            </button>
          )}

          {/* Clone Button (only if saved build) */}
          {isSavedBuild && (
            <button
              type="button"
              onClick={handleClone}
              className="btn-mho-panel whitespace-nowrap !text-xs sm:!text-sm !py-1.5 !px-2.5 sm:!px-3"
              data-tip="Clone build to create a new copy"
              data-tip-label="Clone"
              aria-label={t('Clone')}
            >
              <Copy size={14} />
              <span className="fit-label-minor">{t('Clone')}</span>
            </button>
          )}

          {/* New: fill the planner from the game's Adventurer screens (screenshots or a screen
              recording). Fine-theme green so the new feature stands out. */}
          <button
            type="button"
            onClick={() => setScanMode('images')}
            className="btn-mho-panel btn-mho-new whitespace-nowrap !text-xs sm:!text-sm !py-1.5 !px-2.5 sm:!px-3"
            data-tip="Fill the planner from screenshots of the game's Adventurer screens"
            data-tip-label="Scan Screenshots"
            aria-label={t('Scan Screenshots')}
            data-testid="scan-loadout-images"
          >
            <ScanLine size={14} />
            <span className="fit-label">{t('Scan Screenshots')}</span>
          </button>
          <button
            type="button"
            onClick={() => setScanMode('video')}
            className="btn-mho-panel btn-mho-new whitespace-nowrap !text-xs sm:!text-sm !py-1.5 !px-2.5 sm:!px-3"
            data-tip="Fill the planner from a screen recording of the game's Adventurer screens"
            data-tip-label="Scan Video"
            aria-label={t('Scan Video')}
            data-testid="scan-loadout-video"
          >
            <Film size={14} />
            <span className="fit-label">{t('Scan Video')}</span>
          </button>

          {/* Put the whole build into the hunter's challenges as a project */}
          <AddBuildToChallengesButton />

          {/* Export the build as a shareable image */}
          <ExportBuildImageButton />

          {/* Clear / Start New Button */}
          <button
            type="button"
            onClick={handleClearStartNew}
            className="btn-mho-panel whitespace-nowrap !text-xs sm:!text-sm !py-1.5 !px-2.5 sm:!px-3"
            data-tip="Clear all selections and start a new build"
            data-tip-label="Clear / Start New"
            aria-label={t('Clear / Start New')}
          >
            <RotateCcw size={14} />
            <span className="fit-label-minor">{t('Clear / Start New')}</span>
          </button>
        </div>
        </div>
      </div>

      {/* New, empty build: offer the scan up front, big, in the fine theme */}
      {isEmptyBuild && (
        <div
          className="section-theme mho-panel scan-start flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 p-4 sm:p-5"
          data-rarity-theme="fine"
          data-testid="scan-start"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[var(--theme-accent)] bg-[var(--bg-superior)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--theme-accent)]">
                {t('New')}
              </span>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">{t('Start from your game')}</h2>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
              {t('Take screenshots of your Adventurer screens (attributes, equipment, visage, buddy), or record a short video scrolling through them. We fill in what we can read, and you can fix anything we miss.')}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:w-[26rem] shrink-0">
            <button
              type="button"
              onClick={() => setScanMode('images')}
              className="scan-start__btn"
              data-testid="scan-start-images"
            >
              <ScanLine size={28} />
              <span className="font-display text-sm sm:text-base font-bold">{t('Scan Screenshots')}</span>
              <span className="text-[11px] text-[var(--text-secondary)]">{t('One or more images')}</span>
            </button>
            <button
              type="button"
              onClick={() => setScanMode('video')}
              className="scan-start__btn"
              data-testid="scan-start-video"
            >
              <Film size={28} />
              <span className="font-display text-sm sm:text-base font-bold">{t('Scan Video')}</span>
              <span className="text-[11px] text-[var(--text-secondary)]">{t('Up to 3 minutes')}</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Second Row: Build Meta & Tactical Loadout Dock */}
      <div className="mho-panel has-[[data-dropdown-open]]:relative has-[[data-dropdown-open]]:z-30 flex flex-col gap-3.5 p-3.5 shadow-md">
        {/* Top: Title, Role Toggle, and Description in a tight row */}
        <div className="flex flex-wrap gap-3 items-center justify-between">
          {/* Title & Role */}
          <div className="flex flex-wrap items-center gap-2.5 flex-[1_1_34rem] min-w-0">
            <input 
              ref={titleInputRef}
              type="text" 
              placeholder={t('Build Title (e.g. Thunder Dual Blades Burst)')}
              className="flex-[1_1_14rem] min-w-[10rem] bg-transparent border-b border-[var(--border-subtle)] hover:border-white/30 focus:border-[#FFD700] font-display text-lg sm:text-xl font-bold text-white focus:ring-0 px-1 py-1 placeholder-[var(--text-secondary)] transition-colors"
              value={store.title}
              onChange={(e) => store.setTitle(e.target.value)}
            />
            {/* Build Role Toggle */}
            <div className="flex rounded-md bg-black/30 p-0.5 border border-[var(--border-subtle)] shrink-0">
              <button
                type="button"
                onClick={() => { store.setBuildRole('main'); triggerFeedback('Build role set to: Main'); }}
                className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase transition-all ${
                  store.buildRole === 'main' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'text-mh-slate-500 hover:text-mh-slate-300 border border-transparent'
                }`}
              >
                {t('Main')}
              </button>
              <button
                type="button"
                onClick={() => { store.setBuildRole('support'); triggerFeedback('Build role set to: Non-Main'); }}
                className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase transition-all ${
                  store.buildRole === 'support' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'text-mh-slate-500 hover:text-mh-slate-300 border border-transparent'
                }`}
              >
                {t('Non-Main')}
              </button>
            </div>

            {/* Use Mine / Use All Toggle */}
            <div className="flex items-center bg-black/40 p-0.5 rounded-md border border-[var(--border-subtle)] shrink-0">
              <button
                type="button"
                onClick={() => {
                  store.setUseMine(true);
                  triggerFeedback('Using your cards & crafted weapons');
                }}
                className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                  store.useMine
                    ? 'bg-rarity-5/20 text-rarity-5 border border-rarity-5/40 shadow-sm'
                    : 'text-mh-slate-400 hover:text-white border border-transparent'
                }`}
                title={t('Only use your collection & crafted weapons')}
              >
                <Package size={12} className={store.useMine ? 'text-rarity-5' : 'text-mh-slate-400'} />
                <span>{t('My Collection')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  store.setUseMine(false);
                  triggerFeedback('Using all cards & weapons');
                }}
                className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                  !store.useMine
                    ? 'bg-rarity-5/20 text-rarity-5 border border-rarity-5/40 shadow-sm'
                    : 'text-mh-slate-400 hover:text-white border border-transparent'
                }`}
                title={t('Use all cards and weapons in the database')}
              >
                <Globe size={12} className={!store.useMine ? 'text-rarity-5' : 'text-mh-slate-400'} />
                <span>{t('All Cards')}</span>
              </button>
            </div>
          </div>

          {/* Notes & YouTube link fields */}
          <div className="flex flex-wrap gap-2 flex-[1_1_22rem] min-w-0 2xl:flex-[0_1_36rem]">
            {/* Compact Notes field */}
            <div className="flex-[1_1_10rem] min-w-0">
              <input 
                type="text"
                placeholder={t('Notes or strategy description (optional)...')}
                className="w-full bg-black/30 border border-[var(--border-subtle)] hover:border-white/30 rounded-lg text-xs text-white focus:border-[#FFD700]/70 focus:ring-0 px-3 py-1.5 placeholder-[var(--text-secondary)] transition-colors"
                value={store.description}
                onChange={(e) => store.setDescription(e.target.value)}
              />
            </div>
            {/* YouTube Guide URL field */}
            <div className="flex-[1_1_10rem] min-w-0 relative">
              <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-red-400">
                <Video size={13} />
              </div>
              <input 
                type="url"
                placeholder={t('YouTube video link (optional)...')}
                className="w-full bg-black/30 border border-[var(--border-subtle)] hover:border-white/30 rounded-lg text-xs text-white focus:border-red-500/70 focus:ring-0 pl-8 pr-3 py-1.5 placeholder-[var(--text-secondary)] transition-colors"
                value={store.youtubeUrl}
                onChange={(e) => store.setYoutubeUrl(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Bottom: Tactical Loadout Dock (Adventurer, Weapon Type, Buddy) */}
        <HeroBuddySelector />
      </div>


      {/* 3. Main Layout: Equipment + Visage stacked on the left, Skills on the right so a long skill list scrolls past the visage cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start w-full">
        <div className="flex flex-col gap-4 w-full min-w-0">
          <EquipmentSelector />
          <VisageSelector />
        </div>

        <div className="w-full min-w-0">
          <SkillSummaryPanel />
        </div>
      </div>

      {/* 4. YouTube Video Showcase Panel (When a valid video URL is present) */}
      {getYouTubeEmbedUrl(store.youtubeUrl) && (
        <div className="w-full mho-panel p-4 flex flex-col gap-3 rounded-xl border border-red-500/30 bg-gradient-to-b from-red-950/20 via-black/40 to-black/60 shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white tracking-wide">
              <span className="p-1 rounded bg-red-600/30 text-red-400 border border-red-500/40">
                <Video size={16} />
              </span>
              <span>{t('Video Guide / Showcase')}</span>
            </div>
            <div className="flex items-center gap-3">
              <a
                href={store.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-mh-slate-400 hover:text-white transition-colors"
              >
                <span>{t('Watch on YouTube')}</span>
                <ExternalLink size={12} />
              </a>
              {store.youtubeUrl && (
                <button
                  type="button"
                  onClick={() => store.setYoutubeUrl('')}
                  className="text-[11px] text-mh-slate-500 hover:text-red-400 transition-colors ml-2 cursor-pointer"
                  title={t('Clear video link')}
                >
                  {t('Clear')}
                </button>
              )}
            </div>
          </div>

          <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-black/60 border border-white/10 shadow-inner max-w-4xl mx-auto">
            <iframe
              src={getYouTubeEmbedUrl(store.youtubeUrl)!}
              title={t('YouTube video player for build')}
              className="absolute inset-0 w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {scanMode && <LoadoutScanModal mode={scanMode} onClose={() => setScanMode(null)} onApplied={(m) => window.setTimeout(() => triggerFeedback(m), 60)} />}

      {/* Selection Feedback Notification Toast */}
      {selectionFeedback && (
        <div className="fixed bottom-24 lg:bottom-6 right-6 z-50 flex items-center gap-2 mho-panel-deep !border-[var(--border-active)] text-white text-xs font-semibold px-4 py-2.5 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <span>{t(selectionFeedback)}</span>
        </div>
      )}
    </div>
  );
}
