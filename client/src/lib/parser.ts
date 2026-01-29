export interface MitreTechnique {
  technique_id: string;
  technique_name: string;
  tactics: string[];
  is_subtechnique: boolean;
  confidence: string;
  evidence: string;
}

export interface SpoEntity {
  subject: string;
  subject_type: string;
  predicate: string;
  object: string;
  object_type: string;
}

export interface ReportData {
  text: string;
  spo_list_pred: SpoEntity[];
  mitre_technique_list_pred: MitreTechnique[];
}

export function parseJsonl(content: string): ReportData[] {
  const lines = content.trim().split('\n');
  const data: ReportData[] = [];

  for (const line of lines) {
    try {
      if (line.trim()) {
        const parsed = JSON.parse(line);
        data.push(parsed);
      }
    } catch (e) {
      console.error('Failed to parse JSONL line', e);
    }
  }

  return data;
}
