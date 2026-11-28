export type ChannelName =
  | 'Mic'
  | 'LineIn'
  | 'Console'
  | 'System'
  | 'Game'
  | 'Chat'
  | 'Sample'
  | 'Music'
  | 'Headphones'
  | 'MicMonitor'
  | 'LineOut';

export type SubMixChannelName =
  | 'Mic'
  | 'LineIn'
  | 'Console'
  | 'System'
  | 'Game'
  | 'Chat'
  | 'Sample'
  | 'Music';

export type FaderName = 'A' | 'B' | 'C' | 'D';

export type InputDevice =
  | 'Microphone'
  | 'Chat'
  | 'Music'
  | 'Game'
  | 'Console'
  | 'LineIn'
  | 'System'
  | 'Samples';

export type OutputDevice =
  | 'Headphones'
  | 'BroadcastMix'
  | 'ChatMic'
  | 'Sampler'
  | 'LineOut'
  | 'StreamMix2';

export type MicrophoneType = 'Dynamic' | 'Condenser' | 'Jack';

export type MuteFunction =
  | 'All'
  | 'ToStream'
  | 'ToVoiceChat'
  | 'ToPhones'
  | 'ToLineOut'
  | 'ToStream2'
  | 'ToStreams';

export type MuteState = 'Unmuted' | 'MutedToX' | 'MutedToAll';

export type EqFrequency =
  | 'Equalizer31Hz'
  | 'Equalizer63Hz'
  | 'Equalizer125Hz'
  | 'Equalizer250Hz'
  | 'Equalizer500Hz'
  | 'Equalizer1KHz'
  | 'Equalizer2KHz'
  | 'Equalizer4KHz'
  | 'Equalizer8KHz'
  | 'Equalizer16KHz';

export type EffectBankPreset =
  | 'Preset1'
  | 'Preset2'
  | 'Preset3'
  | 'Preset4'
  | 'Preset5'
  | 'Preset6';

export type SampleBank = 'A' | 'B' | 'C';
export type SampleButton = 'TopLeft' | 'TopRight' | 'BottomLeft' | 'BottomRight';
export type SamplePlaybackMode =
  | 'PlayNext'
  | 'PlayStop'
  | 'PlayFade'
  | 'StopOnRelease'
  | 'FadeOnRelease'
  | 'Loop';
export type SamplePlayOrder = 'Sequential' | 'Random';

export type FaderDisplayStyle = 'TwoColour' | 'Gradient' | 'Meter' | 'GradientMeter';
export type AnimationMode =
  | 'RetroRainbow'
  | 'RainbowDark'
  | 'RainbowBright'
  | 'Simple'
  | 'Ripple'
  | 'None';
export type WaterfallDirection = 'Down' | 'Up' | 'Off';
export type ButtonColourOffStyle = 'Dimmed' | 'Colour2' | 'DimmedColour2';
export type VodMode = 'Routable' | 'StreamNoMusic';
export type Mix = 'A' | 'B';

export type ReverbStyle = 'Library' | 'DarkBloom' | 'MusicClub' | 'RealPlate' | 'Chapel' | 'HockeyArena';
export type EchoStyle = 'Quarter' | 'Eighth' | 'Triplet' | 'PingPong' | 'ClassicSlap' | 'MultiTap';
export type PitchStyle = 'Narrow' | 'Wide';
export type GenderStyle = 'Narrow' | 'Medium' | 'Wide';
export type MegaphoneStyle = 'Megaphone' | 'Radio' | 'OnThePhone' | 'Overdrive' | 'BuzzCutt' | 'Tweed';
export type RobotStyle = 'Robot1' | 'Robot2' | 'Robot3';
export type HardTuneStyle = 'Natural' | 'Medium' | 'Hard';
export type HardTuneSource = 'All' | 'Music' | 'Game' | 'LineIn' | 'System';

export interface Scribble {
  file_name: string | null;
  bottom_text: string | null;
  left_text: string | null;
  inverted: boolean;
}

export interface FaderStatus {
  channel: ChannelName;
  mute_type: MuteFunction;
  scribble: Scribble | null;
  mute_state: MuteState;
}

export interface MicSettings {
  mic_type: MicrophoneType;
  mic_gains: Record<MicrophoneType, number>;
  equaliser: {
    gain: Record<EqFrequency, number>;
    frequency: Record<EqFrequency, number>;
  };
  equaliser_mini: {
    gain: Record<string, number>;
    frequency: Record<string, number>;
  };
  noise_gate: {
    threshold: number;
    attack: number;
    release: number;
    enabled: boolean;
    attenuation: number;
  };
  compressor: {
    threshold: number;
    ratio: number;
    attack: number;
    release: number;
    makeup_gain: number;
  };
}

export interface Submix {
  volume: number;
  linked: boolean;
  ratio: number;
}

export interface Levels {
  submix_supported: boolean;
  output_monitor: OutputDevice;
  volumes: Record<ChannelName, number>;
  submix: {
    inputs: Record<SubMixChannelName, Submix>;
    outputs: Record<OutputDevice, Mix>;
  } | null;
  bleep: number;
  deess: number;
}

export interface Effects {
  is_enabled: boolean;
  active_preset: EffectBankPreset;
  preset_names: Record<EffectBankPreset, string>;
  current: {
    reverb: {
      style: ReverbStyle;
      amount: number;
      decay: number;
      early_level: number;
      tail_level: number;
      pre_delay: number;
      lo_colour: number;
      hi_colour: number;
      hi_factor: number;
      diffuse: number;
      mod_speed: number;
      mod_depth: number;
    };
    echo: {
      style: EchoStyle;
      amount: number;
      feedback: number;
      tempo: number;
      delay_left: number;
      delay_right: number;
      feedback_left: number;
      feedback_right: number;
    };
    pitch: {
      style: PitchStyle;
      amount: number;
      character: number;
    };
    gender: {
      style: GenderStyle;
      amount: number;
    };
    megaphone: {
      is_enabled: boolean;
      style: MegaphoneStyle;
      amount: number;
      post_gain: number;
    };
    robot: {
      is_enabled: boolean;
      style: RobotStyle;
      low_gain: number;
      low_freq: number;
      low_width: number;
      mid_gain: number;
      mid_freq: number;
      mid_width: number;
      high_gain: number;
      high_freq: number;
      high_width: number;
      waveform: number;
      pulse_width: number;
      threshold: number;
      dry_mix: number;
    };
    hard_tune: {
      is_enabled: boolean;
      style: HardTuneStyle;
      amount: number;
      rate: number;
      window: number;
      source: HardTuneSource;
    };
  };
}

export interface SamplerButtonState {
  function: SamplePlaybackMode;
  order: SamplePlayOrder;
  samples: Array<{ name: string; start_pct: number; stop_pct: number }>;
  is_playing: boolean;
  is_recording: boolean;
}

export interface Sampler {
  processing_state: { progress: number | null; last_error: string | null };
  active_bank: SampleBank;
  clear_active: boolean;
  record_buffer: number;
  banks: Record<SampleBank, Record<SampleButton, SamplerButtonState>>;
}

export interface Lighting {
  animation: {
    supported: boolean;
    mode: AnimationMode;
    mod1: number;
    mod2: number;
    waterfall_direction: WaterfallDirection;
  };
  faders: Record<FaderName, { style: FaderDisplayStyle; colours: { colour_one: string; colour_two: string } }>;
  buttons: Record<string, { off_style: ButtonColourOffStyle; colours: { colour_one: string; colour_two: string } }>;
  simple: Record<string, { colour_one: string }>;
  sampler: Record<string, { off_style: ButtonColourOffStyle; colours: { colour_one: string; colour_two: string; colour_three: string } }>;
  encoders: Record<string, { colour_one: string; colour_two: string; colour_three: string }>;
}

export interface MixerStatus {
  hardware: {
    versions: {
      firmware: [number, number, number | null, number | null];
      fpga_count: number;
      dice: [number, number, number | null, number | null];
    };
    serial_number: string;
    manufactured_date: string;
    device_type: 'Full' | 'Mini' | 'Unknown';
    colour_way: 'Black' | 'White';
  };
  fader_status: Record<FaderName, FaderStatus>;
  mic_status: MicSettings;
  levels: Levels;
  router: Record<InputDevice, Record<OutputDevice, boolean>>;
  cough_button: {
    is_toggle: boolean;
    mute_type: MuteFunction;
    state: MuteState;
  };
  lighting: Lighting;
  effects: Effects | null;
  sampler: Sampler | null;
  settings: {
    mute_hold_duration: number;
    vc_mute_also_mute_cm: boolean;
    enable_monitor_with_fx: boolean;
    reset_sampler_on_clear: boolean;
    lock_faders: boolean;
    fade_duration: number;
    vod_mode: VodMode;
  };
  button_down: Record<string, boolean>;
  profile_name: string;
  mic_profile_name: string;
}

export interface DaemonStatus {
  config: {
    http_settings: { enabled: boolean; bind_address: string; cors_enabled: boolean; port: number };
    daemon_version: string;
    autostart_enabled: boolean;
    show_tray_icon: boolean;
    allow_network_access: boolean;
    open_ui_on_launch: boolean;
    platform: string;
  };
  mixers: Record<string, MixerStatus>;
  paths: {
    profile_directory: string;
    mic_profile_directory: string;
    samples_directory: string;
    presets_directory: string;
    icons_directory: string;
    logs_directory: string;
  };
  files: {
    profiles: string[];
    mic_profiles: string[];
    presets: string[];
    samples: Record<string, { name: string; gain_pct: number }>;
    icons: string[];
  };
}

export const EQ_BANDS: Array<{ key: EqFrequency; label: string; hz: number; hint: string }> = [
  { key: 'Equalizer31Hz', label: '31 Hz', hz: 31, hint: 'Sub / vibrations bras' },
  { key: 'Equalizer63Hz', label: '63 Hz', hz: 63, hint: 'Grondement / plosives' },
  { key: 'Equalizer125Hz', label: '125 Hz', hz: 125, hint: 'Chaleur / proximité' },
  { key: 'Equalizer250Hz', label: '250 Hz', hz: 250, hint: 'Zone sourde SM7B' },
  { key: 'Equalizer500Hz', label: '500 Hz', hz: 500, hint: 'Corps nasal / boîte' },
  { key: 'Equalizer1KHz', label: '1 kHz', hz: 1000, hint: 'Timbre vocal' },
  { key: 'Equalizer2KHz', label: '2 kHz', hz: 2000, hint: 'Présence SM7B' },
  { key: 'Equalizer4KHz', label: '4 kHz', hz: 4000, hint: 'Articulation / clarté' },
  { key: 'Equalizer8KHz', label: '8 kHz', hz: 8000, hint: 'Brillance / sibilance' },
  { key: 'Equalizer16KHz', label: '16 kHz', hz: 16000, hint: 'Air studio' },
];

export const GATE_TIMES_MS: number[] = [
  10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200,
  250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950, 1000,
  1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900, 2000,
];

export const COMP_RATIOS: string[] = [
  '1.0:1', '1.1:1', '1.2:1', '1.4:1', '1.6:1', '1.8:1', '2.0:1',
  '2.5:1', '3.2:1', '4.0:1', '5.6:1', '8.0:1', '16.0:1', '32.0:1', '64.0:1',
];

export const COMP_RATIO_VALUES: number[] = [
  1.0, 1.1, 1.2, 1.4, 1.6, 1.8, 2.0, 2.5, 3.2, 4.0, 5.6, 8.0, 16.0, 32.0, 64.0,
];

export const COMP_ATTACK_MS: number[] = [
  0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 23, 26, 30, 35, 40,
];

export const COMP_RELEASE_MS: number[] = [
  0, 15, 25, 35, 45, 55, 65, 75, 85, 100, 115, 140, 170, 230, 340, 680, 1000, 1500, 2000, 3000,
];

export const ALL_CHANNELS: Array<{ key: ChannelName; label: string; color: string }> = [
  { key: 'Mic', label: 'Micro (SM7B)', color: '#22d3ee' },
  { key: 'Chat', label: 'Voice Chat', color: '#818cf8' },
  { key: 'Music', label: 'Musique', color: '#ec4899' },
  { key: 'Game', label: 'Jeu', color: '#10b981' },
  { key: 'Console', label: 'Console', color: '#f59e0b' },
  { key: 'LineIn', label: 'Line In', color: '#14b8a6' },
  { key: 'System', label: 'Système', color: '#38bdf8' },
  { key: 'Sample', label: 'Samples', color: '#a855f7' },
  { key: 'Headphones', label: 'Casque', color: '#e2e8f0' },
  { key: 'MicMonitor', label: 'Retour Micro', color: '#fbbf24' },
  { key: 'LineOut', label: 'Line Out', color: '#94a3b8' },
];

export const FADER_CHANNELS: ChannelName[] = [
  'Mic', 'Chat', 'Music', 'Game', 'Console', 'LineIn', 'System', 'Sample', 'Headphones', 'LineOut',
];

export const INPUT_DEVICES: Array<{ key: InputDevice; label: string }> = [
  { key: 'Microphone', label: 'Micro SM7B' },
  { key: 'Chat', label: 'Voice Chat' },
  { key: 'Music', label: 'Musique' },
  { key: 'Game', label: 'Jeu' },
  { key: 'Console', label: 'Console' },
  { key: 'LineIn', label: 'Line In' },
  { key: 'System', label: 'Système' },
  { key: 'Samples', label: 'Samples' },
];

export const OUTPUT_DEVICES: Array<{ key: OutputDevice; label: string }> = [
  { key: 'Headphones', label: 'Casque' },
  { key: 'BroadcastMix', label: 'Broadcast Mix' },
  { key: 'ChatMic', label: 'Chat Mic' },
  { key: 'Sampler', label: 'Sampler' },
  { key: 'LineOut', label: 'Line Out' },
  { key: 'StreamMix2', label: 'Stream Mix 2' },
];
