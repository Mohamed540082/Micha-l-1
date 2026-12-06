import { ArrowRight, ChevronLeft, Play, Search, Square, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  COUNTRIES,
  REGIONS,
  getAllVoicesForCountry,
  type CountryInfo,
  type RegionId,
  type VoicePreset,
} from '../data/voices';
import { CountryFlag } from './CountryFlag';

export type MainCategory = 'arab' | 'foreign';
export type LibraryStep = 'countries' | 'groups' | 'voices';

interface VoiceLibraryProps {
  selectedRegion: RegionId;
  selectedCountryId: string;
  selectedVoiceId: string;
  activePlayingVoiceId: string | null;
  isLoading: boolean;
  isPlaying: boolean;
  externalNav?: { step: LibraryStep; countryId?: string; nonce: number } | null;
  onSelectRegion: (regionId: RegionId) => void;
  onSelectCountry: (countryId: string) => void;
  onSelectVoice: (countryId: string, voiceId: string) => void;
  onPreviewVoice: (countryId: string, voiceId: string) => void;
  onStopPreview: () => void;
}

const ARAB_REGIONS: RegionId[] = ['maghreb', 'mashreq', 'gulf'];
const FOREIGN_REGIONS: RegionId[] = ['french', 'english'];

function formatVoiceCount(count: number): string {
  if (count === 1) return 'صوت واحد';
  if (count === 2) return 'صوتان';
  if (count >= 3 && count <= 10) return `${count} أصوات`;
  return `${count} صوتاً`;
}

function shortGroupLabel(title: string): string {
  if (title.startsWith('رجال')) return 'رجال';
  if (title.startsWith('نساء')) return 'نساء';
  return title;
}

export function VoiceLibrary({
  selectedRegion,
  selectedCountryId,
  selectedVoiceId,
  activePlayingVoiceId,
  isLoading,
  isPlaying,
  externalNav,
  onSelectRegion,
  onSelectCountry,
  onSelectVoice,
  onPreviewVoice,
  onStopPreview,
}: VoiceLibraryProps) {
  const [query, setQuery] = useState('');
  const [mainCategory, setMainCategory] = useState<MainCategory>(() =>
    ARAB_REGIONS.includes(selectedRegion) ? 'arab' : 'foreign',
  );
  const [regionFilter, setRegionFilter] = useState<RegionId | 'all'>('all');
  const [step, setStep] = useState<LibraryStep>('countries');
  const [activeGroupId, setActiveGroupId] = useState<string>('');

  useEffect(() => {
    const nextMain: MainCategory = ARAB_REGIONS.includes(selectedRegion) ? 'arab' : 'foreign';
    setMainCategory(nextMain);
  }, [selectedRegion]);

  useEffect(() => {
    if (!externalNav) return;
    if (externalNav.countryId) {
      const c = COUNTRIES.find((x) => x.id === externalNav.countryId);
      if (c) {
        setMainCategory(ARAB_REGIONS.includes(c.region) ? 'arab' : 'foreign');
      }
    }
    setStep(externalNav.step);
    setActiveGroupId('');
    setQuery('');
  }, [externalNav]);

  const categoryRegions = useMemo(() => {
    const ids = mainCategory === 'arab' ? ARAB_REGIONS : FOREIGN_REGIONS;
    return REGIONS.filter((r) => ids.includes(r.id));
  }, [mainCategory]);

  const visibleCountries = useMemo(() => {
    const targetRegionIds =
      regionFilter === 'all'
        ? categoryRegions.map((r) => r.id)
        : categoryRegions.filter((r) => r.id === regionFilter).map((r) => r.id);

    const countryIds = REGIONS.filter((r) => targetRegionIds.includes(r.id)).flatMap(
      (r) => r.countryIds,
    );

    return countryIds
      .map((id) => COUNTRIES.find((c) => c.id === id))
      .filter((c): c is CountryInfo => Boolean(c));
  }, [categoryRegions, regionFilter]);

  const currentCountry = useMemo(
    () => COUNTRIES.find((c) => c.id === selectedCountryId) ?? COUNTRIES[0],
    [selectedCountryId],
  );

  const activeRegion = useMemo(
    () => REGIONS.find((r) => r.id === currentCountry.region) ?? REGIONS[0],
    [currentCountry.region],
  );

  const totalCountryVoices = useMemo(
    () => getAllVoicesForCountry(currentCountry).length,
    [currentCountry],
  );

  const currentGroup = useMemo(
    () => currentCountry.groups.find((g) => g.id === activeGroupId) ?? currentCountry.groups[0],
    [activeGroupId, currentCountry.groups],
  );

  const arabCountryCount = useMemo(
    () =>
      REGIONS.filter((r) => ARAB_REGIONS.includes(r.id)).reduce(
        (sum, r) => sum + r.countryIds.length,
        0,
      ),
    [],
  );

  const foreignCountryCount = useMemo(
    () =>
      REGIONS.filter((r) => FOREIGN_REGIONS.includes(r.id)).reduce(
        (sum, r) => sum + r.countryIds.length,
        0,
      ),
    [],
  );

  const trimmedQuery = query.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return null;
    const matches: Array<{ country: CountryInfo; groupTitle: string; voice: VoicePreset }> = [];
    for (const country of COUNTRIES) {
      for (const group of country.groups) {
        for (const voice of group.voices) {
          const haystack = `${voice.name} ${voice.desc} ${country.name} ${group.title}`.toLowerCase();
          if (haystack.includes(trimmedQuery)) {
            matches.push({ country, groupTitle: group.title, voice });
          }
        }
      }
    }
    return matches;
  }, [trimmedQuery]);

  function handleSwitchMainCategory(next: MainCategory) {
    setMainCategory(next);
    setRegionFilter('all');
    setStep('countries');
    setActiveGroupId('');
    const firstRegionId = next === 'arab' ? ARAB_REGIONS[0] : FOREIGN_REGIONS[0];
    onSelectRegion(firstRegionId);
  }

  function handleSwitchRegionFilter(next: RegionId | 'all') {
    setRegionFilter(next);
    setStep('countries');
    if (next !== 'all') {
      onSelectRegion(next);
    }
  }

  function handleOpenCountry(countryId: string) {
    onSelectCountry(countryId);
    setActiveGroupId('');
    setStep('groups');
  }

  function handleOpenGroup(groupId: string) {
    setActiveGroupId(groupId);
    setStep('voices');
  }

  return (
    <section
      id="voices"
      aria-label="المكتبة الصوتية"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Top library header + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            مكتبة الأصوات
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            اختر أصوات العرب أو أصوات الأجانب، ثم البلد، ثم القسم المطلوب
          </p>
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن صوت أو بلد..."
            aria-label="ابحث عن صوت أو بلد"
            className="w-full pr-9 pl-8 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {searchResults ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>
              نتائج البحث عن «{query.trim()}» ·{' '}
              <span className="tabular-nums font-medium text-slate-900 dark:text-slate-100">
                {searchResults.length}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-blue-700 dark:text-blue-400 hover:underline font-medium cursor-pointer"
            >
              العودة للأقسام
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                لا توجد أصوات مطابقة لبحثك. جرّب كلمة مثل «عرفات» أو «الجزائري» أو «الفرنسي».
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {searchResults.map(({ country, groupTitle, voice }) => {
                const isSelected = selectedCountryId === country.id && selectedVoiceId === voice.id;
                const isActive = activePlayingVoiceId === voice.id;
                return (
                  <VoiceCard
                    key={`${country.id}-${voice.id}`}
                    voice={voice}
                    country={country}
                    subtitlePrefix={`${country.name} · ${groupTitle}`}
                    isSelected={isSelected}
                    isActive={isActive && (isLoading || isPlaying)}
                    isLoading={isLoading && isActive}
                    onSelect={() => {
                      onSelectRegion(country.region);
                      onSelectCountry(country.id);
                      onSelectVoice(country.id, voice.id);
                    }}
                    onPreview={() => {
                      onSelectRegion(country.region);
                      onSelectCountry(country.id);
                      onPreviewVoice(country.id, voice.id);
                    }}
                    onStop={onStopPreview}
                  />
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Level 1: Two Main Tabs — أصوات العرب vs أصوات الأجانب */}
          <div
            role="tablist"
            aria-label="تصنيف الأصوات الرئيسي"
            className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mainCategory === 'arab'}
              onClick={() => handleSwitchMainCategory('arab')}
              className={`py-2.5 px-4 rounded-lg text-sm sm:text-base font-bold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                mainCategory === 'arab'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              أصوات العرب ({arabCountryCount})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mainCategory === 'foreign'}
              onClick={() => handleSwitchMainCategory('foreign')}
              className={`py-2.5 px-4 rounded-lg text-sm sm:text-base font-bold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                mainCategory === 'foreign'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              أصوات الأجانب ({foreignCountryCount})
            </button>
          </div>

          {/* STEP 1: Countries Grid ONLY (no voices dumped!) */}
          {step === 'countries' && (
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="تصفية حسب الجهة"
                className="flex items-center gap-1.5 overflow-x-auto pb-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={regionFilter === 'all'}
                  onClick={() => handleSwitchRegionFilter('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    regionFilter === 'all'
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                  }`}
                >
                  {mainCategory === 'arab' ? 'كل البلدان العربية' : 'كل البلدان الأجنبية'}
                </button>

                {categoryRegions.map((region) => {
                  const active = regionFilter === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSwitchRegionFilter(region.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                      }`}
                    >
                      {region.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {visibleCountries.map((country) => {
                  const voiceCount = getAllVoicesForCountry(country).length;
                  return (
                    <button
                      key={country.id}
                      type="button"
                      onClick={() => handleOpenCountry(country.id)}
                      className="flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 hover:border-blue-600 dark:hover:border-blue-500 text-right transition-colors cursor-pointer group"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <CountryFlag countryId={country.id} className="w-6 h-4" />
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {country.name}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        <span>{voiceCount}</span>
                        <ChevronLeft
                          className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors"
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: Country Section Boxes ONLY (رجال، نساء، أطفال، الأصوات الأصلية...) */}
          {step === 'groups' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('countries')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>البلدان</span>
                  </button>
                  <div className="flex items-center gap-2.5">
                    <CountryFlag countryId={currentCountry.id} className="w-6 h-4" />
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                      {currentCountry.name}{' '}
                      <span className="text-slate-500 dark:text-slate-400 font-semibold tabular-nums">
                        ({totalCountryVoices})
                      </span>
                    </h3>
                  </div>
                </div>

                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {activeRegion.name} · اختر القسم
                </span>
              </div>

              {currentCountry.hint && (
                <p className="text-sm text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg px-3.5 py-2.5">
                  {currentCountry.hint}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentCountry.groups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => handleOpenGroup(group.id)}
                    className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 hover:border-blue-600 dark:hover:border-blue-500 text-right transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-base text-slate-900 dark:text-slate-100">
                          {shortGroupLabel(group.title)}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {group.title} · {formatVoiceCount(group.voices.length)}
                        </div>
                      </div>
                    </div>

                    <ChevronLeft
                      className="w-5 h-5 text-slate-400 group-hover:text-blue-600 shrink-0 transition-colors"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: Voices inside the chosen section ONLY */}
          {step === 'voices' && currentGroup && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep('countries')}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                  >
                    البلدان
                  </button>
                  <span className="text-slate-400 text-xs" aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={() => setStep('groups')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <CountryFlag countryId={currentCountry.id} className="w-4 h-3" />
                    <span>{currentCountry.name}</span>
                  </button>
                  <span className="text-slate-400 text-xs" aria-hidden="true">/</span>
                  <span className="text-sm font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                    {shortGroupLabel(currentGroup.title)} ({currentGroup.voices.length})
                  </span>
                </div>

                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatVoiceCount(currentGroup.voices.length)}
                </span>
              </div>

              {currentCountry.hint && (
                <p className="text-sm text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg px-3.5 py-2.5">
                  {currentCountry.hint}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentGroup.voices.map((voice) => {
                  const isSelected = selectedVoiceId === voice.id;
                  const isActive = activePlayingVoiceId === voice.id;
                  return (
                    <VoiceCard
                      key={voice.id}
                      voice={voice}
                      country={currentCountry}
                      isSelected={isSelected}
                      isActive={isActive && (isLoading || isPlaying)}
                      isLoading={isLoading && isActive}
                      onSelect={() => onSelectVoice(currentCountry.id, voice.id)}
                      onPreview={() => onPreviewVoice(currentCountry.id, voice.id)}
                      onStop={onStopPreview}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

interface VoiceCardProps {
  voice: VoicePreset;
  country: CountryInfo;
  subtitlePrefix?: string;
  isSelected: boolean;
  isActive: boolean;
  isLoading: boolean;
  onSelect: () => void;
  onPreview: () => void;
  onStop: () => void;
}

function VoiceCard({
  voice,
  country,
  subtitlePrefix,
  isSelected,
  isActive,
  isLoading,
  onSelect,
  onPreview,
  onStop,
}: VoiceCardProps) {
  return (
    <div
      className={`group relative flex items-start justify-between gap-3 rounded-lg p-3.5 text-right transition-colors ${
        isSelected
          ? 'bg-blue-50/70 dark:bg-blue-950/40 border-2 border-blue-700 dark:border-blue-500'
          : 'bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600'
      }`}
    >
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={(e) => {
          e.preventDefault();
          onSelect();
        }}
        className="min-w-0 flex-1 space-y-1 text-right cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded-md"
      >
        <div className="flex items-center gap-2">
          {subtitlePrefix && <CountryFlag countryId={country.id} className="w-4 h-3" />}
          <span className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
            {voice.name}
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {subtitlePrefix ? `${subtitlePrefix} · ` : ''}
          {voice.desc}
        </p>
      </button>

      {isActive ? (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onStop();
          }}
          aria-label={`إيقاف صوت ${voice.name}`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold border border-red-500 bg-red-600 hover:bg-red-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
        >
          <Square className="w-3 h-3 fill-current" aria-hidden="true" />
          <span>{isLoading ? 'إيقاف (جاري...)' : 'إيقاف'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onPreview();
          }}
          aria-label={`جرّب صوت ${voice.name}`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-amber-500 hover:bg-amber-500 hover:text-slate-950 dark:hover:bg-amber-500 dark:hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        >
          <Play className="w-3 h-3 fill-current" aria-hidden="true" />
          <span>جرّب</span>
        </button>
      )}
    </div>
  );
}
