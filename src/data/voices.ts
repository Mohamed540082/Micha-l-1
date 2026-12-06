export type RegionId = 'maghreb' | 'mashreq' | 'gulf' | 'french' | 'english';

export type ToneId = 'normal' | 'warm' | 'lively' | 'story' | 'ad' | 'dramatic';

export type PrebuiltVoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface VoicePreset {
  id: string;
  name: string;
  desc: string;
  gender: 'male' | 'female' | 'child';
  category: 'original' | 'edited_male' | 'edited_female' | 'children' | 'men' | 'women';
  isEdited?: boolean;
  prebuiltVoice: PrebuiltVoiceName;
  stylePrompt: string;
  webLang: string;
}

export interface VoiceGroup {
  id: string;
  title: string;
  voices: VoicePreset[];
}

export interface CountryInfo {
  id: string;
  name: string;
  region: RegionId;
  hint?: string;
  sampleText: string;
  groups: VoiceGroup[];
}

export interface RegionInfo {
  id: RegionId;
  name: string;
  countryIds: string[];
}

export interface TonePreset {
  id: ToneId;
  label: string;
  styleModifier: string;
}

export const TONES: TonePreset[] = [
  {
    id: 'normal',
    label: 'عادي',
    styleModifier: 'natural balanced pacing and conversational tone',
  },
  {
    id: 'warm',
    label: 'هادئ',
    styleModifier: 'calm, gentle, soothing, warm and relaxed delivery',
  },
  {
    id: 'lively',
    label: 'حيوي',
    styleModifier: 'energetic, upbeat, enthusiastic, bright social-media style delivery',
  },
  {
    id: 'story',
    label: 'حكواتي',
    styleModifier: 'expressive storytelling narration with warm dramatic pauses',
  },
  {
    id: 'ad',
    label: 'إعلاني',
    styleModifier: 'crisp, persuasive commercial advertisement voiceover projection',
  },
  {
    id: 'dramatic',
    label: 'درامي',
    styleModifier: 'deep emotional cinematic tension and serious dramatic gravitas',
  },
];

export const REGIONS: RegionInfo[] = [
  {
    id: 'maghreb',
    name: 'المغرب العربي',
    countryIds: ['ma', 'dz', 'tn', 'ly'],
  },
  {
    id: 'mashreq',
    name: 'مصر والشام والعراق',
    countryIds: ['eg', 'jo', 'lb', 'sy', 'iq'],
  },
  {
    id: 'gulf',
    name: 'الخليج واليمن',
    countryIds: ['sa', 'ae', 'kw', 'qa', 'om', 'bh', 'ye'],
  },
  {
    id: 'french',
    name: 'الفرنسية',
    countryIds: ['fr', 'ca'],
  },
  {
    id: 'english',
    name: 'الإنجليزية',
    countryIds: ['gb', 'us', 'au'],
  },
];

const MA_SAMPLE =
  'سلام! هادي تجربة ديال صوت الدارجة. كتب النص ديالك هنا، اختار الصوت اللي بغيتي، ومن بعد سمع النتيجة بصوت واضح وطبيعي.';

export const COUNTRIES: CountryInfo[] = [
  {
    id: 'ma',
    name: 'المغرب',
    region: 'maghreb',
    sampleText: MA_SAMPLE,
    groups: [
      {
        id: 'ma-original',
        title: 'الأصوات الأصلية',
        voices: [
          {
            id: 'ar-MA-JamalNeural',
            name: 'جمال المغربي',
            desc: 'رجل · صوت أصلي متوازن وطبيعي',
            gender: 'male',
            category: 'original',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Moroccan male speaker speaking authentic Moroccan Darija Arabic with clear natural Casablanca-Rabat intonation and balanced baritone tone',
            webLang: 'ar-MA',
          },
          {
            id: 'ar-MA-MounaNeural',
            name: 'منى المغربية',
            desc: 'امرأة · صوت أصلي دافئ وواضح',
            gender: 'female',
            category: 'original',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Moroccan female speaker speaking authentic Moroccan Darija Arabic with warm, natural, articulate Moroccan cadence',
            webLang: 'ar-MA',
          },
        ],
      },
      {
        id: 'ma-edited-men',
        title: 'رجال — أصوات معدّلة',
        voices: [
          {
            id: 'm-arafat',
            name: 'عرفات المغربي',
            desc: 'صوت مميز · نبرة دارجة مغربية دافئة ومقنعة',
            gender: 'male',
            category: 'edited_male',
            isEdited: true,
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Charismatic Moroccan male creator and narrator voice inspired by Arafat style, warm rich baritone speaking fluent natural Moroccan Darija with engaging modern social-media storytelling rhythm, crisp consonants, and expressive pauses',
            webLang: 'ar-MA',
          },
          {
            id: 'm-deep',
            name: 'الجهوري العميق',
            desc: 'صوت معدّل · نبرة غليظة للإعلانات والتقديم',
            gender: 'male',
            category: 'edited_male',
            isEdited: true,
            prebuiltVoice: 'Fenrir',
            stylePrompt:
              'Deep resonant authoritative Moroccan male voiceover artist, low rich bass chest timbre for commercials and trailers, speaking Moroccan Darija Arabic',
            webLang: 'ar-MA',
          },
          {
            id: 'm-story',
            name: 'الحكواتي',
            desc: 'صوت معدّل · إيقاع بطيء ودافئ للحكايات',
            gender: 'male',
            category: 'edited_male',
            isEdited: true,
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Traditional Moroccan Hakawati storyteller male voice, warm nostalgic cadence, measured slow narrative rhythm in Moroccan Darija Arabic',
            webLang: 'ar-MA',
          },
          {
            id: 'm-news',
            name: 'المذيع الرسمي',
            desc: 'صوت معدّل · إلقاء واضح وقوي للأخبار',
            gender: 'male',
            category: 'edited_male',
            isEdited: true,
            prebuiltVoice: 'Fenrir',
            stylePrompt:
              'Crisp professional Moroccan broadcast news anchor male voice, confident formal projection and clear articulation',
            webLang: 'ar-MA',
          },
          {
            id: 'm-elder',
            name: 'الشيخ الرزين',
            desc: 'صوت معدّل · صوت عميق وبطيء ورزين',
            gender: 'male',
            category: 'edited_male',
            isEdited: true,
            prebuiltVoice: 'Fenrir',
            stylePrompt:
              'Wise elderly Moroccan gentleman voice, deep calm dignified slow tempo, seasoned warm resonance in Moroccan Darija Arabic',
            webLang: 'ar-MA',
          },
          {
            id: 'm-drama',
            name: 'الراوي الدرامي',
            desc: 'صوت معدّل · نبرة قوية للقصص والتشويق',
            gender: 'male',
            category: 'edited_male',
            isEdited: true,
            prebuiltVoice: 'Fenrir',
            stylePrompt:
              'Intense dramatic Moroccan male narrator, suspenseful cinematic delivery with strong emotional gravitas in Moroccan Darija',
            webLang: 'ar-MA',
          },
          {
            id: 'm-young',
            name: 'الشاب',
            desc: 'صوت معدّل · صوت شبابي خفيف وسريع',
            gender: 'male',
            category: 'edited_male',
            isEdited: true,
            prebuiltVoice: 'Puck',
            stylePrompt:
              'Young energetic Moroccan man in his early twenties, upbeat modern conversational street Darija cadence, crisp and lively',
            webLang: 'ar-MA',
          },
        ],
      },
      {
        id: 'ma-edited-women',
        title: 'نساء — أصوات معدّلة',
        voices: [
          {
            id: 'm-calm',
            name: 'منى الهادئة',
            desc: 'صوت معدّل · نبرة ناعمة للشرح والتعليم',
            gender: 'female',
            category: 'edited_female',
            isEdited: true,
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Soft, calm, reassuring Moroccan female educator voice, gentle unhurried clarity for tutorials and explanations in Moroccan Darija',
            webLang: 'ar-MA',
          },
          {
            id: 'm-lively',
            name: 'منى الحيوية',
            desc: 'صوت معدّل · إيقاع سريع ونشيط للريلز',
            gender: 'female',
            category: 'edited_female',
            isEdited: true,
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Bright energetic Moroccan female content creator voice, smiling upbeat fast-paced delivery ideal for reels and social videos in Moroccan Darija',
            webLang: 'ar-MA',
          },
          {
            id: 'm-ad',
            name: 'الإعلانية',
            desc: 'صوت معدّل · نبرة مشرقة للإشهار',
            gender: 'female',
            category: 'edited_female',
            isEdited: true,
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Polished sparkling Moroccan female commercial voiceover artist, confident inviting promotional tone in Moroccan Darija',
            webLang: 'ar-MA',
          },
          {
            id: 'm-grand',
            name: 'الجدّة الحكّاءة',
            desc: 'صوت معدّل · صوت دافئ وبطيء للحكايات',
            gender: 'female',
            category: 'edited_female',
            isEdited: true,
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Warm affectionate older Moroccan grandmother voice, gentle lower pitch, slow comforting bedtime storytelling cadence in Moroccan Darija',
            webLang: 'ar-MA',
          },
        ],
      },
      {
        id: 'ma-children',
        title: 'أطفال',
        voices: [
          {
            id: 'm-boy',
            name: 'الطفل',
            desc: 'صوت معدّل · صوت رفيع ومرح بحال الصغار',
            gender: 'child',
            category: 'children',
            isEdited: true,
            prebuiltVoice: 'Puck',
            stylePrompt:
              'Young Moroccan boy around 8 years old, higher youthful playful child pitch, cheerful innocent Moroccan Darija speech',
            webLang: 'ar-MA',
          },
          {
            id: 'm-girl',
            name: 'الطفلة',
            desc: 'صوت معدّل · صوت رفيع ولطيف بحال الصغار',
            gender: 'child',
            category: 'children',
            isEdited: true,
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Young Moroccan girl around 8 years old, sweet bright high child pitch, gentle playful Moroccan Darija speech',
            webLang: 'ar-MA',
          },
        ],
      },
    ],
  },
  {
    id: 'dz',
    name: 'الجزائر',
    region: 'maghreb',
    sampleText: 'السلام عليكم، مرحبا بكم في تجربة الصوت باللهجة الجزائرية. اكتب النص واضغط على زر التشغيل.',
    groups: [
      {
        id: 'dz-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-DZ-IsmaelNeural',
            name: 'إسماعيل الجزائري',
            desc: 'رجل · صوت أصلي باللهجة الجزائرية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Algerian male speaker speaking authentic Algerian Arabic dialect with clear warm baritone intonation',
            webLang: 'ar-DZ',
          },
        ],
      },
      {
        id: 'dz-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-DZ-AminaNeural',
            name: 'أمينة الجزائرية',
            desc: 'امرأة · صوت أصلي باللهجة الجزائرية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Algerian female speaker speaking authentic Algerian Arabic dialect with natural warm clarity',
            webLang: 'ar-DZ',
          },
        ],
      },
    ],
  },
  {
    id: 'tn',
    name: 'تونس',
    region: 'maghreb',
    sampleText: 'عسلامة! هاذي تجربة متاع تحويل النص لصوت باللهجة التونسية بطريقة واضحة وطبيعية.',
    groups: [
      {
        id: 'tn-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-TN-HediNeural',
            name: 'هادي التونسي',
            desc: 'رجل · صوت أصلي باللهجة التونسية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Tunisian male speaker speaking authentic Tunisian Arabic dialect with natural rhythmic intonation',
            webLang: 'ar-TN',
          },
        ],
      },
      {
        id: 'tn-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-TN-ReemNeural',
            name: 'ريم التونسية',
            desc: 'امرأة · صوت أصلي باللهجة التونسية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Native Tunisian female speaker speaking authentic Tunisian Arabic dialect with bright expressive warmth',
            webLang: 'ar-TN',
          },
        ],
      },
    ],
  },
  {
    id: 'ly',
    name: 'ليبيا',
    region: 'maghreb',
    sampleText: 'السلام عليكم، أهلا بيكم في تجربة الصوت باللهجة الليبية الواضحة والطبيعية.',
    groups: [
      {
        id: 'ly-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-LY-OmarNeural',
            name: 'عمر الليبي',
            desc: 'رجل · صوت أصلي باللهجة الليبية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Libyan male speaker speaking authentic Libyan Arabic dialect with steady warm baritone clarity',
            webLang: 'ar-LY',
          },
        ],
      },
      {
        id: 'ly-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-LY-ImanNeural',
            name: 'إيمان الليبية',
            desc: 'امرأة · صوت أصلي باللهجة الليبية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Libyan female speaker speaking authentic Libyan Arabic dialect with graceful warm articulation',
            webLang: 'ar-LY',
          },
        ],
      },
    ],
  },
  {
    id: 'eg',
    name: 'مصر',
    region: 'mashreq',
    sampleText: 'أهلاً بيكم! دي تجربة سريعة لتحويل الكلام المكتوب لصوت مصري طبيعي وواضح جداً.',
    groups: [
      {
        id: 'eg-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-EG-ShakirNeural',
            name: 'شاكر المصري',
            desc: 'رجل · صوت أصلي باللهجة المصرية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Egyptian male speaker speaking authentic Cairene Egyptian Arabic with friendly natural warmth',
            webLang: 'ar-EG',
          },
        ],
      },
      {
        id: 'eg-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-EG-SalmaNeural',
            name: 'سلمى المصرية',
            desc: 'امرأة · صوت أصلي باللهجة المصرية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Native Egyptian female speaker speaking authentic Egyptian Arabic with lively clear articulation',
            webLang: 'ar-EG',
          },
        ],
      },
    ],
  },
  {
    id: 'jo',
    name: 'الأردن',
    region: 'mashreq',
    sampleText: 'مرحباً بكم، هذه تجربة لتحويل النص العربي إلى صوت أردني طبيعي وواضح.',
    groups: [
      {
        id: 'jo-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-JO-TaimNeural',
            name: 'تيم الأردني',
            desc: 'رجل · صوت أصلي باللهجة الأردنية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Puck',
            stylePrompt:
              'Native Jordanian male speaker speaking authentic Jordanian Levantine Arabic with clear warm delivery',
            webLang: 'ar-JO',
          },
        ],
      },
      {
        id: 'jo-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-JO-SanaNeural',
            name: 'سناء الأردنية',
            desc: 'امرأة · صوت أصلي باللهجة الأردنية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Jordanian female speaker speaking authentic Jordanian Levantine Arabic with natural poised tone',
            webLang: 'ar-JO',
          },
        ],
      },
    ],
  },
  {
    id: 'lb',
    name: 'لبنان',
    region: 'mashreq',
    sampleText: 'مرحبا، هيدي تجربة سريعة لتحويل النص المكتوب لصوت لبناني طبيعي ودافئ.',
    groups: [
      {
        id: 'lb-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-LB-RamiNeural',
            name: 'رامي اللبناني',
            desc: 'رجل · صوت أصلي باللهجة اللبنانية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Puck',
            stylePrompt:
              'Native Lebanese male speaker speaking authentic Lebanese Arabic with smooth friendly melodic intonation',
            webLang: 'ar-LB',
          },
        ],
      },
      {
        id: 'lb-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-LB-LaylaNeural',
            name: 'ليلى اللبنانية',
            desc: 'امرأة · صوت أصلي باللهجة اللبنانية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Native Lebanese female speaker speaking authentic Lebanese Arabic with bright warm expressive charm',
            webLang: 'ar-LB',
          },
        ],
      },
    ],
  },
  {
    id: 'sy',
    name: 'سوريا',
    region: 'mashreq',
    sampleText: 'أهلاً وسهلاً فيكم، هاد مثال لتحويل النص لصوت سوري دافي وواضح.',
    groups: [
      {
        id: 'sy-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-SY-LaithNeural',
            name: 'ليث السوري',
            desc: 'رجل · صوت أصلي باللهجة السورية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Syrian male speaker speaking authentic Damascene Syrian Arabic with warm resonant storytelling tone',
            webLang: 'ar-SY',
          },
        ],
      },
      {
        id: 'sy-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-SY-AmanyNeural',
            name: 'أماني السورية',
            desc: 'امرأة · صوت أصلي باللهجة السورية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Syrian female speaker speaking authentic Syrian Arabic with gentle melodious clarity',
            webLang: 'ar-SY',
          },
        ],
      },
    ],
  },
  {
    id: 'iq',
    name: 'العراق',
    region: 'mashreq',
    sampleText: 'هلا بيكم، هاي تجربة بسيطة حتى نحول النص المكتوب إلى صوت عراقي واضح وطبيعي.',
    groups: [
      {
        id: 'iq-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-IQ-BasselNeural',
            name: 'باسل العراقي',
            desc: 'رجل · صوت أصلي باللهجة العراقية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Fenrir',
            stylePrompt:
              'Native Iraqi male speaker speaking authentic Baghdadi Iraqi Arabic with rich warm authoritative tone',
            webLang: 'ar-IQ',
          },
        ],
      },
      {
        id: 'iq-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-IQ-RanaNeural',
            name: 'رنا العراقية',
            desc: 'امرأة · صوت أصلي باللهجة العراقية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Iraqi female speaker speaking authentic Iraqi Arabic with warm articulate expression',
            webLang: 'ar-IQ',
          },
        ],
      },
    ],
  },
  {
    id: 'sa',
    name: 'السعودية',
    region: 'gulf',
    sampleText: 'حياكم الله، هذه تجربة تحويل النص إلى صوت باللهجة السعودية بكل وضوح وطبيعية.',
    groups: [
      {
        id: 'sa-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-SA-HamedNeural',
            name: 'حامد السعودي',
            desc: 'رجل · صوت أصلي باللهجة السعودية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Saudi Arabian male speaker speaking authentic Saudi Gulf Arabic with poised natural dignity',
            webLang: 'ar-SA',
          },
        ],
      },
      {
        id: 'sa-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-SA-ZariyahNeural',
            name: 'زارية السعودية',
            desc: 'امرأة · صوت أصلي باللهجة السعودية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Saudi Arabian female speaker speaking authentic Saudi Arabic with warm confident clarity',
            webLang: 'ar-SA',
          },
        ],
      },
    ],
  },
  {
    id: 'ae',
    name: 'الإمارات',
    region: 'gulf',
    sampleText: 'مرحبا الساع، هذه تجربة لتحويل النص المكتوب إلى صوت إماراتي واضح ومميز.',
    groups: [
      {
        id: 'ae-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-AE-HamdanNeural',
            name: 'حمدان الإماراتي',
            desc: 'رجل · صوت أصلي باللهجة الإماراتية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Emirati male speaker speaking authentic UAE Emirati Arabic with welcoming warm baritone',
            webLang: 'ar-AE',
          },
        ],
      },
      {
        id: 'ae-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-AE-FatimaNeural',
            name: 'فاطمة الإماراتية',
            desc: 'امرأة · صوت أصلي باللهجة الإماراتية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Native Emirati female speaker speaking authentic UAE Emirati Arabic with polished bright warmth',
            webLang: 'ar-AE',
          },
        ],
      },
    ],
  },
  {
    id: 'kw',
    name: 'الكويت',
    region: 'gulf',
    sampleText: 'هلا فيكم، هذي تجربة سريعة لتحويل النص إلى صوت باللهجة الكويتية.',
    groups: [
      {
        id: 'kw-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-KW-FahedNeural',
            name: 'فهد الكويتي',
            desc: 'رجل · صوت أصلي باللهجة الكويتية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Puck',
            stylePrompt:
              'Native Kuwaiti male speaker speaking authentic Kuwaiti Gulf Arabic with friendly natural cadence',
            webLang: 'ar-KW',
          },
        ],
      },
      {
        id: 'kw-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-KW-NouraNeural',
            name: 'نورة الكويتية',
            desc: 'امرأة · صوت أصلي باللهجة الكويتية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Kuwaiti female speaker speaking authentic Kuwaiti Gulf Arabic with warm clear voice',
            webLang: 'ar-KW',
          },
        ],
      },
    ],
  },
  {
    id: 'qa',
    name: 'قطر',
    region: 'gulf',
    sampleText: 'يا هلا ومرحبا، هذه تجربة صوتية باللهجة القطرية لقراءة النصوص بوضوح.',
    groups: [
      {
        id: 'qa-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-QA-MoazNeural',
            name: 'معاذ القطري',
            desc: 'رجل · صوت أصلي باللهجة القطرية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Qatari male speaker speaking authentic Qatari Gulf Arabic with calm clear resonance',
            webLang: 'ar-QA',
          },
        ],
      },
      {
        id: 'qa-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-QA-AmalNeural',
            name: 'أمل القطرية',
            desc: 'امرأة · صوت أصلي باللهجة القطرية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Qatari female speaker speaking authentic Qatari Gulf Arabic with gentle refined clarity',
            webLang: 'ar-QA',
          },
        ],
      },
    ],
  },
  {
    id: 'om',
    name: 'عُمان',
    region: 'gulf',
    sampleText: 'أهلاً وسهلاً بكم، هذه تجربة عملية لتحويل النصوص إلى صوت عُماني هادئ وواضح.',
    groups: [
      {
        id: 'om-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-OM-AbdullahNeural',
            name: 'عبدالله العماني',
            desc: 'رجل · صوت أصلي باللهجة العُمانية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Omani male speaker speaking authentic Omani Arabic with calm gracious baritone clarity',
            webLang: 'ar-OM',
          },
        ],
      },
      {
        id: 'om-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-OM-AyshaNeural',
            name: 'عائشة العمانية',
            desc: 'امرأة · صوت أصلي باللهجة العُمانية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Omani female speaker speaking authentic Omani Arabic with gentle soothing articulation',
            webLang: 'ar-OM',
          },
        ],
      },
    ],
  },
  {
    id: 'bh',
    name: 'البحرين',
    region: 'gulf',
    sampleText: 'حياكم الله، هذه تجربة تحويل النص إلى صوت باللهجة البحرينية بوضوح تام.',
    groups: [
      {
        id: 'bh-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-BH-AliNeural',
            name: 'علي البحريني',
            desc: 'رجل · صوت أصلي باللهجة البحرينية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Puck',
            stylePrompt:
              'Native Bahraini male speaker speaking authentic Bahraini Gulf Arabic with warm engaging cadence',
            webLang: 'ar-BH',
          },
        ],
      },
      {
        id: 'bh-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-BH-LailaNeural',
            name: 'ليلى البحرينية',
            desc: 'امرأة · صوت أصلي باللهجة البحرينية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Native Bahraini female speaker speaking authentic Bahraini Gulf Arabic with bright friendly clarity',
            webLang: 'ar-BH',
          },
        ],
      },
    ],
  },
  {
    id: 'ye',
    name: 'اليمن',
    region: 'gulf',
    sampleText: 'حياكم الله جميعاً، هذه تجربة لتحويل النص المكتوب إلى صوت يمني أصيل وواضح.',
    groups: [
      {
        id: 'ye-men',
        title: 'رجال',
        voices: [
          {
            id: 'ar-YE-SalehNeural',
            name: 'صالح اليمني',
            desc: 'رجل · صوت أصلي باللهجة اليمنية',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Fenrir',
            stylePrompt:
              'Native Yemeni male speaker speaking authentic Yemeni Arabic with warm grounded timbre',
            webLang: 'ar-YE',
          },
        ],
      },
      {
        id: 'ye-women',
        title: 'نساء',
        voices: [
          {
            id: 'ar-YE-MaryamNeural',
            name: 'مريم اليمنية',
            desc: 'امرأة · صوت أصلي باللهجة اليمنية',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Yemeni female speaker speaking authentic Yemeni Arabic with sincere clear intonation',
            webLang: 'ar-YE',
          },
        ],
      },
    ],
  },
  {
    id: 'fr',
    name: 'فرنسا',
    region: 'french',
    hint: 'اكتب النص بالفرنسية للحصول على نطق سليم وطبيعي.',
    sampleText: 'Bonjour ! Voici un aperçu rapide de la synthèse vocale avec une voix française claire et naturelle.',
    groups: [
      {
        id: 'fr-men',
        title: 'رجال',
        voices: [
          {
            id: 'fr-FR-HenriNeural',
            name: 'هنري الفرنسي',
            desc: 'رجل · صوت فرنسي أصلي',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Parisian French male speaker with refined warm baritone articulation in French',
            webLang: 'fr-FR',
          },
          {
            id: 'fr-FR-RemyMultilingualNeural',
            name: 'ريمي الفرنسي',
            desc: 'رجل · صوت أصلي · متعدد اللغات',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Puck',
            stylePrompt:
              'Native French multilingual male speaker, fluid modern Parisian pronunciation, adapts smoothly across French and mixed phrases',
            webLang: 'fr-FR',
          },
        ],
      },
      {
        id: 'fr-women',
        title: 'نساء',
        voices: [
          {
            id: 'fr-FR-DeniseNeural',
            name: 'دونيز الفرنسية',
            desc: 'امرأة · صوت فرنسي أصلي',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native French female speaker with crisp warm Parisian broadcast clarity in French',
            webLang: 'fr-FR',
          },
          {
            id: 'fr-FR-VivienneMultilingualNeural',
            name: 'فيفيان الفرنسية',
            desc: 'امرأة · صوت أصلي · متعددة اللغات',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Native French multilingual female speaker, expressive polished French intonation with natural multilingual fluidity',
            webLang: 'fr-FR',
          },
        ],
      },
    ],
  },
  {
    id: 'ca',
    name: 'كندا (فرنسية)',
    region: 'french',
    hint: 'اكتب النص بالفرنسية للحصول على نطق كندي سليم.',
    sampleText: 'Bonjour tout le monde ! Ceci est une démonstration vocale en français canadien naturel et fluide.',
    groups: [
      {
        id: 'ca-men',
        title: 'رجال',
        voices: [
          {
            id: 'fr-CA-JeanNeural',
            name: 'جان الكندي',
            desc: 'رجل · صوت فرنسي كندي أصلي',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native Canadian French male speaker from Quebec with warm authentic Quebecois French accent',
            webLang: 'fr-CA',
          },
        ],
      },
      {
        id: 'ca-women',
        title: 'نساء',
        voices: [
          {
            id: 'fr-CA-SylvieNeural',
            name: 'سيلفي الكندية',
            desc: 'امرأة · صوت فرنسي كندي أصلي',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native Canadian French female speaker from Quebec with friendly authentic Quebecois French cadence',
            webLang: 'fr-CA',
          },
        ],
      },
    ],
  },
  {
    id: 'gb',
    name: 'بريطانيا',
    region: 'english',
    hint: 'اكتب النص بالإنجليزية للحصول على نطق بريطاني سليم.',
    sampleText: 'Hello there! This is a crisp British English voice preview designed for natural clarity.',
    groups: [
      {
        id: 'gb-men',
        title: 'رجال',
        voices: [
          {
            id: 'en-GB-RyanNeural',
            name: 'رايان البريطاني',
            desc: 'رجل · صوت إنجليزي بريطاني أصلي',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native British male speaker with clear modern Received Pronunciation English accent',
            webLang: 'en-GB',
          },
        ],
      },
      {
        id: 'gb-women',
        title: 'نساء',
        voices: [
          {
            id: 'en-GB-SoniaNeural',
            name: 'سونيا البريطانية',
            desc: 'امرأة · صوت إنجليزي بريطاني أصلي',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native British female speaker with articulate warm London British English intonation',
            webLang: 'en-GB',
          },
        ],
      },
    ],
  },
  {
    id: 'us',
    name: 'أمريكا',
    region: 'english',
    hint: 'اكتب النص بالإنجليزية للحصول على نطق أمريكي سليم.',
    sampleText: 'Hey there! Welcome to the voice studio. Choose any voice style and listen to the instant AI preview.',
    groups: [
      {
        id: 'us-men',
        title: 'رجال',
        voices: [
          {
            id: 'en-US-AndrewMultilingualNeural',
            name: 'أندرو الأمريكي',
            desc: 'رجل · صوت أصلي · متعدد اللغات',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Charon',
            stylePrompt:
              'Native American English multilingual male speaker, warm approachable podcast host delivery, smooth across English and foreign phrases',
            webLang: 'en-US',
          },
          {
            id: 'en-US-GuyNeural',
            name: 'غاي الأمريكي',
            desc: 'رجل · صوت إنجليزي أمريكي أصلي',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Fenrir',
            stylePrompt:
              'Native American English male speaker with confident warm broadcast baritone',
            webLang: 'en-US',
          },
        ],
      },
      {
        id: 'us-women',
        title: 'نساء',
        voices: [
          {
            id: 'en-US-AvaMultilingualNeural',
            name: 'آفا الأمريكية',
            desc: 'امرأة · صوت أصلي · متعددة اللغات',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Native American English multilingual female speaker, bright expressive studio clarity',
            webLang: 'en-US',
          },
          {
            id: 'en-US-JennyNeural',
            name: 'جيني الأمريكية',
            desc: 'امرأة · صوت إنجليزي أمريكي أصلي',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Kore',
            stylePrompt:
              'Native American English female speaker with warm conversational American accent',
            webLang: 'en-US',
          },
        ],
      },
    ],
  },
  {
    id: 'au',
    name: 'أستراليا',
    region: 'english',
    hint: 'اكتب النص بالإنجليزية للحصول على نطق أسترالي سليم.',
    sampleText: 'G’day! Here is a quick Australian English voice preview with natural studio warmth.',
    groups: [
      {
        id: 'au-men',
        title: 'رجال',
        voices: [
          {
            id: 'en-AU-WilliamNeural',
            name: 'ويليام الأسترالي',
            desc: 'رجل · صوت إنجليزي أسترالي أصلي',
            gender: 'male',
            category: 'men',
            prebuiltVoice: 'Puck',
            stylePrompt:
              'Native Australian English male speaker with relaxed friendly Australian accent',
            webLang: 'en-AU',
          },
        ],
      },
      {
        id: 'au-women',
        title: 'نساء',
        voices: [
          {
            id: 'en-AU-NatashaNeural',
            name: 'ناتاشا الأسترالية',
            desc: 'امرأة · صوت إنجليزي أسترالي أصلي',
            gender: 'female',
            category: 'women',
            prebuiltVoice: 'Zephyr',
            stylePrompt:
              'Native Australian English female speaker with bright clear Australian accent',
            webLang: 'en-AU',
          },
        ],
      },
    ],
  },
];

export function getCountryById(countryId: string): CountryInfo {
  return COUNTRIES.find((c) => c.id === countryId) ?? COUNTRIES[0];
}

export function getAllVoicesForCountry(country: CountryInfo): VoicePreset[] {
  return country.groups.flatMap((g) => g.voices);
}

export function findVoice(countryId: string, voiceId: string): VoicePreset {
  const country = getCountryById(countryId);
  const voices = getAllVoicesForCountry(country);
  return voices.find((v) => v.id === voiceId) ?? voices[0];
}

export function getToneById(toneId: ToneId): TonePreset {
  return TONES.find((t) => t.id === toneId) ?? TONES[0];
}
