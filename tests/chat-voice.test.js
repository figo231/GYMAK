import {it,expect,vi,describe,beforeEach} from 'vitest';

const plugin = {start:vi.fn(async()=>({recording:true})),stop:vi.fn(),cancel:vi.fn(async()=>{})};
let native = true;
vi.mock('@capacitor/core', () => ({
  Capacitor: {isNativePlatform: () => native, isPluginAvailable: () => native},
  registerPlugin: () => plugin,
}));
const invoke = vi.fn();
vi.mock('../src/lib/supabaseClient', () => ({
  supabase: {functions:{invoke:(...a)=>invoke(...a)}},
}));

const voice = await import('../src/lib/chatVoice');

const b64 = (bytes) => Buffer.from(bytes).toString('base64');

describe('voice notes', () => {
  beforeEach(() => { native = true; plugin.stop.mockReset(); plugin.start.mockReset(); invoke.mockReset(); });

  it('turns the recorder output into an audio/mp4 blob with the same bytes', () => {
    const blob = voice.base64ToBlob(b64([0, 1, 2, 250]), 'audio/mp4');
    expect(blob.type).toBe('audio/mp4');
    expect(blob.size).toBe(4);
  });

  it('keys a saved note per account so two accounts on one phone never share audio', () => {
    expect(voice.voiceLocalKey('user-a', 'note-1')).toBe('user-a:note-1');
    expect(() => voice.voiceLocalKey('', 'note-1')).toThrow();
  });

  it('refuses a note over the 200 KB photo-sized limit instead of uploading it', async () => {
    plugin.stop.mockResolvedValue({audioBase64:b64(new Array(voice.VOICE_MAX_BYTES + 1).fill(7)), msDuration:5000, mimeType:'audio/mp4'});
    await expect(voice.finishVoiceNote()).rejects.toThrow('voice_too_large');
    expect(invoke).not.toHaveBeenCalled();
  });

  it('refuses a note longer than one minute', async () => {
    plugin.stop.mockResolvedValue({audioBase64:b64([1, 2, 3, 4]), msDuration:75000, mimeType:'audio/mp4'});
    await expect(voice.finishVoiceNote()).rejects.toThrow('voice_too_long');
  });

  it('refuses a note shorter than a second', async () => {
    plugin.stop.mockResolvedValue({audioBase64:b64([1, 2, 3, 4]), msDuration:400, mimeType:'audio/mp4'});
    await expect(voice.finishVoiceNote()).rejects.toThrow('voice_too_short');
  });

  it('accepts a normal one-minute note and keeps its duration', async () => {
    plugin.stop.mockResolvedValue({audioBase64:b64(new Array(180000).fill(3)), msDuration:59000, mimeType:'audio/mp4'});
    const note = await voice.finishVoiceNote();
    expect(note.ms).toBe(59000);
    expect(note.blob.type).toBe('audio/mp4');
    expect(note.blob.size).toBe(180000);
  });

  it('never sends anything that is not audio/mp4', async () => {
    const bad = new Blob([new Uint8Array([1, 2, 3])], {type:'audio/webm'});
    await expect(voice.sendVoice('u', 'thread', 'nonce', bad, 2000)).rejects.toThrow('invalid_voice');
    expect(invoke).not.toHaveBeenCalled();
  });

  it('says the microphone is off in both languages', () => {
    expect(voice.voiceSendError(Error('mic_denied'), false)).toContain('المايك');
    expect(voice.voiceSendError(Error('mic_denied'), true)).toContain('microphone');
  });

  it('explains the daily cap and the storage guard in both languages', () => {
    expect(voice.voiceSendError(Error('voice_daily_limit'), false)).toContain('10');
    expect(voice.voiceSendError(Error('voice_daily_limit'), true)).toContain('10');
    expect(voice.voiceSendError(Error('photo_storage_full'), false)).toContain('مساحة');
    expect(voice.voiceSendError(Error('photo_storage_full'), true)).toContain('storage');
  });

  it('is honest that recording is app-only', () => {
    native = false;
    expect(voice.voiceSupported()).toBe(false);
    expect(voice.voiceSendError(Error('voice_unsupported'), true)).toContain('app');
  });
});
