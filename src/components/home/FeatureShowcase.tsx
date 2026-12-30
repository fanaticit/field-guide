import { Link } from '../../i18n/router';
import { ArrowRight, Crosshair, ExternalLink, Play } from 'lucide-react';
import { cn } from '../../lib/utils';
import { getYouTubeEmbedUrl } from '../../lib/youtube';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

type Accent = 'superior' | 'epic' | 'fine' | 'rare';

interface Feature {
  title: string;
  description: string;
  /** Screenshot in /public/img/home. Omit for features that only show for signed-in hunters. */
  image?: string;
  imageAlt?: string;
  youtubeUrl?: string;
  videoAspect?: 'shorts' | 'standard';
  to: string;
  linkLabel: string;
}

interface Section {
  accent: Accent;
  icon: string;
  title: string;
  tagline: string;
  features: Feature[];
}

const SECTIONS: Section[] = [
  {
    accent: 'superior',
    icon: '/img/ui/Objective.png',
    title: msg('Season 0'),
    tagline: msg('This season\'s tools for tracking Anonymous Request objectives.'),
    features: [
      {
        title: msg('Season 0 Objectives - Find Duplicates'),
        description:
          msg('Add the Anonymous Requests you hold (up to 10). We group the ones you can clear in the same hunt and flag duplicates. Tap ✓ when a quest is done, then add the new ones you buy.'),
        youtubeUrl: 'https://youtube.com/shorts/DFrg1RDjN_g?feature=share',
        videoAspect: 'shorts',
        to: '/seasonal/objectives',
        linkLabel: msg('Open Season 0 Objectives'),
      },
    ],
  },
  {
    accent: 'epic',
    icon: '/img/ui/Equipment%20Icon.png',
    title: 'Armory',
    tagline: msg('Find, plan and share the gear builds that power your hunts.'),
    features: [
      {
        title: msg('Browse every armour piece'),
        description:
          msg('Explore all the armour sets with each piece\'s defence, resistances, skills and set bonuses. Use it to come up with an armour build for each of your main and support characters.'),
        youtubeUrl: 'https://youtube.com/shorts/8YuKjDmewgo?feature=share',
        videoAspect: 'shorts',
        to: '/armory/armour',
        linkLabel: msg('Browse armour'),
      },
      {
        title: msg('Browse community builds'),
        description:
          msg('See what other hunters are running. Search by title, author, hunter or weapon, then upvote the builds you like so the best ones rise to the top of the list.'),
        image: 'armory-builds',
        imageAlt: 'Community builds list in the Armory',
        to: '/armory',
        linkLabel: msg('Browse builds'),
      },
      {
        title: msg('Create, save and chase your builds'),
        description:
          msg('Put together your own build in the Build Planner with a hunter, buddy, weapon, armour and visage cards, then save it. Challenge yourself to hunt down the items you are still missing.'),
        image: 'build-planner',
        imageAlt: 'Build Planner showing equipment, visage cards and skills',
        to: '/armory/planner',
        linkLabel: msg('Open the Build Planner'),
      },
    ],
  },
  {
    accent: 'rare',
    icon: '/img/ui/Challenge%20Icon.png',
    title: 'Challenges',
    tagline: msg('Your personal field guide for what to hunt next.'),
    features: [
      {
        title: msg('Know what to hunt each time you log in'),
        description:
          msg('Complete your collection of weapons, armour, visage cards, adventurers and buddies to unlock better builds. Weapons, armour and visage cards tell you which monsters to hunt; adventurers and buddies go on your recruitment list. Store and organize your goals into Projects to track full builds or custom sets together.'),
        youtubeUrl: 'https://youtube.com/shorts/DSptBWrux24?feature=share',
        videoAspect: 'shorts',
        to: '/challenges',
        linkLabel: msg('Start a challenge'),
      },
      {
        title: msg('Track your buddies'),
        description:
          msg('Mark which buddies you own and see at a glance whether your collection is complete. Missing one? Add it to your recruitment list so you know who to aim for.'),
        image: 'buddies',
        imageAlt: 'Buddies collection with rarity, role and core passives',
        to: '/challenges/buddies',
        linkLabel: msg('View buddies'),
      },
      {
        title: msg('Compare Weapons'),
        description:
          msg('Select and compare two weapons to see what damage and skills they have in later upgrade of rarity.'),
        image: 'compare-weapons',
        imageAlt: 'Weapon comparison modal showing stats across all available rarity tiers',
        to: '/challenges/weapons',
        linkLabel: msg('View Weapons'),
      },
    ],
  },
  {
    accent: 'fine',
    icon: '/img/ui/TabIcon_Role_Amulet.png',
    title: 'Gallery',
    tagline: msg('Visage Cards: manage your collection and build sets worth sharing.'),
    features: [
      {
        title: msg('Check My Card'),
        description:
          msg('Evaluate your Visage Cards and see their calculated Power level. Review a clear breakdown of how each stat and roll is scored so you know which cards are worth keeping and upgrading.'),
        youtubeUrl: 'https://youtube.com/shorts/X1612hrbDn8?feature=share',
        videoAspect: 'shorts',
        to: '/gallery/check',
        linkLabel: 'Check my Card',
      },
      {
        title: msg('Manage your My Cards collection'),
        description:
          msg('Save and inspect the Superior Visage Cards you own in game, track levels, base tiers, resketch rolls, and compare copies side by side.'),
        image: 'visage-collection',
        imageAlt: 'My Visage Cards collection grouped by ink set',
        to: '/gallery/my-cards',
        linkLabel: 'Open My Cards',
      },
      {
        title: msg('Create sets and link them to your builds'),
        description:
          msg('Assemble a five card Visage set within the point cap, watch the ink set bonuses light up, and send it straight to the Build Planner to attach it to a build.'),
        image: 'visage-builder',
        imageAlt: 'Visage set builder with card slots and set bonuses',
        to: '/gallery/set',
        linkLabel: 'Build a set',
      },
      {
        title: msg('Share your sets with others'),
        description:
          msg('Publish your sets for the community to browse. Everyone can see the core effect and active bonuses, and signed in hunters see at a glance which sets they can build with their own cards.'),
        image: 'visage-sets',
        imageAlt: 'Community Visage sets with core effects and Send to Planner buttons',
        to: '/gallery/sets',
        linkLabel: msg('Browse Visage sets'),
      },
    ],
  },
];

const ACCENT: Record<Accent, { text: string; border: string; bg: string; glow: string }> = {
  superior: {
    text: 'text-[var(--rarity-superior)]',
    border: 'border-[var(--rarity-superior)]/40',
    bg: 'bg-[var(--bg-superior)]',
    glow: 'hover:shadow-[0_0_28px_rgba(222,194,103,0.28)]',
  },
  epic: {
    text: 'text-[var(--rarity-epic)]',
    border: 'border-[var(--rarity-epic)]/40',
    bg: 'bg-[var(--bg-epic)]',
    glow: 'hover:shadow-[0_0_28px_rgba(156,98,214,0.28)]',
  },
  fine: {
    text: 'text-[var(--rarity-fine)]',
    border: 'border-[var(--rarity-fine)]/40',
    bg: 'bg-[var(--bg-fine)]',
    glow: 'hover:shadow-[0_0_28px_rgba(117,182,112,0.28)]',
  },
  rare: {
    text: 'text-[var(--rarity-rare)]',
    border: 'border-[var(--rarity-rare)]/40',
    bg: 'bg-[var(--bg-rare)]',
    glow: 'hover:shadow-[0_0_28px_rgba(98,169,209,0.28)]',
  },
};

function FeatureVisual({ feature, accent }: { feature: Feature; accent: Accent }) {
  const t = useT();
  const a = ACCENT[accent];

  if (feature.youtubeUrl) {
    const embedUrl = getYouTubeEmbedUrl(feature.youtubeUrl);
    const isShorts = feature.videoAspect === 'shorts';

    if (embedUrl) {
      if (isShorts) {
        return (
          <div className="flex flex-col items-center justify-center w-full">
            <div
              className={cn(
                'w-full max-w-[280px] aspect-[9/16] rounded-2xl overflow-hidden border-2 bg-black/90 shadow-2xl relative ring-1 ring-white/10',
                a.border,
                a.glow,
              )}
            >
              <iframe
                src={embedUrl}
                title={t('{title} - Video Shorts', { title: feature.title })}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
            <a
              href={feature.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn('mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline', a.text)}
            >
              <Play size={11} fill="currentColor" />
              <span>{t('Watch Shorts on YouTube')}</span>
              <ExternalLink size={11} />
            </a>
          </div>
        );
      }

      return (
        <div className="w-full">
          <div
            className={cn(
              'w-full aspect-video rounded-xl overflow-hidden border shadow-xl relative',
              a.border,
              a.glow,
            )}
          >
            <iframe
              src={embedUrl}
              title={t('{title} - Video', { title: feature.title })}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>
          <a
            href={feature.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn('mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline', a.text)}
          >
            <Play size={11} fill="currentColor" />
            <span>{t('Watch on YouTube')}</span>
            <ExternalLink size={11} />
          </a>
        </div>
      );
    }
  }

  if (!feature.image) {
    return (
      <div
        className={cn(
          'flex aspect-[1348/860] w-full flex-col items-center justify-center gap-3 rounded-xl border p-6 text-center',
          a.border,
          a.bg,
        )}
      >
        <Crosshair size={44} className={a.text} />
        <p className="font-display text-lg font-bold uppercase tracking-wide text-white">{t('Hunting Targets')}</p>
        <p className="max-w-xs text-xs leading-relaxed text-[#A3A3A3]">
          {t('Your personal list of monsters and materials appears here once you sign in and add your first challenge.')}
        </p>
      </div>
    );
  }

  return (
    <Link
      to={feature.to}
      className={cn('block overflow-hidden rounded-xl border shadow-xl transition-shadow', a.border, a.glow)}
    >
      <img
        src={`/img/home/${feature.image}.jpg`}
        alt={t(feature.imageAlt ?? t(feature.title))}
        width={1348}
        height={860}
        loading="lazy"
        draggable={false}
        className="block h-auto w-full"
      />
    </Link>
  );
}

export default function FeatureShowcase() {
  const t = useT();
  return (
    <div className="space-y-20">
      {SECTIONS.map((section) => {
        const a = ACCENT[section.accent];
        return (
          <section key={section.title} className="space-y-10">
            <div className="flex items-center gap-4">
              <img src={section.icon} alt="" draggable={false} className="h-12 w-12 shrink-0 object-contain drop-shadow-md" />
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white sm:text-3xl">
                  <span className={cn('mr-2 text-base', a.text)}>❖</span>
                  {t(section.title)}
                </h2>
                <p className="mt-1 text-sm text-[#A3A3A3]">{t(section.tagline)}</p>
              </div>
              <div className="hidden h-px flex-1 bg-white/10 sm:block" />
            </div>

            <div className="space-y-14">
              {section.features.map((feature, i) => (
                <div key={feature.title} className="grid items-center gap-6 lg:grid-cols-5 lg:gap-10">
                  <div className={cn('space-y-3 lg:col-span-2', i % 2 === 1 && 'lg:order-2')}>
                    <h3 className="font-display text-xl font-bold text-white">{t(feature.title)}</h3>
                    <p className="leading-relaxed text-[#A3A3A3]">{t(feature.description)}</p>
                    <Link
                      to={feature.to}
                      className={cn(
                        'group inline-flex items-center gap-1.5 text-sm font-semibold transition-colors hover:text-white',
                        a.text,
                      )}
                    >
                      <span>{t(feature.linkLabel)}</span>
                      <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                  <div className={cn('lg:col-span-3', i % 2 === 1 && 'lg:order-1')}>
                    <FeatureVisual feature={feature} accent={section.accent} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
