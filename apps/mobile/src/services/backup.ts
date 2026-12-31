import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import {
  addDays,
  exportHistoryToCsv,
  exportStateToJson,
  parseAndValidateImportJson,
  todayDateString,
  type ProjectBetterState,
} from '@project-better/core';

export async function shareJsonBackup(state: ProjectBetterState): Promise<void> {
  const filename = `project-better-backup-${todayDateString()}.json`;
  const json = exportStateToJson(state);
  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  file.write(json);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Android sharing is unavailable on this device.');
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Export Project Better JSON Backup',
    UTI: 'public.json',
  });
}

export async function shareCsvHistory(state: ProjectBetterState, days = 90): Promise<void> {
  const endDate = todayDateString();
  const startDate = addDays(endDate, -(days - 1));
  const filename = `project-better-history-${endDate}.csv`;
  const csv = exportHistoryToCsv(state, startDate, endDate);
  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  file.write(csv);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Android sharing is unavailable on this device.');
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export Project Better CSV History',
    UTI: 'public.comma-separated-values-text',
  });
}

export async function pickAndImportJsonBackup(): Promise<
  { status: 'cancelled' } | { status: 'error'; message: string } | { status: 'ok'; state: ProjectBetterState }
> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]) {
    return { status: 'cancelled' };
  }

  try {
    const asset = result.assets[0];
    const file = new File(asset.uri);
    const rawText = await file.text();
    const parsed = parseAndValidateImportJson(rawText);
    if (!parsed.ok) {
      return { status: 'error', message: parsed.error };
    }
    return { status: 'ok', state: parsed.state };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Unable to read selected backup file.',
    };
  }
}
