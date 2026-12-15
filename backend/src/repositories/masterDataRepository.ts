import masterData from '../data/masterData.json';
import {
  advanceMasterDataRecordStatus,
  bulkCreateMasterDataRecords,
  createMasterDataRecord,
  deleteMasterDataRecord,
  getInitialMasterDataSeed,
  MasterDataCreateInput,
  MasterDataRecord,
  MasterDataTabId,
  MasterDataUpdateInput,
  sendBackToDraftMasterDataRecord,
  updateMasterDataRecord,
} from '../shared/masterData';

const KNOWN_SKUS: string[] = (masterData.nodes as Array<{ id: string; name: string; level: number }>)
  .filter((n) => n.level === 5)
  .flatMap((n) => [n.id, n.name]);

class MasterDataRepository {
  private records: MasterDataRecord[] = getInitialMasterDataSeed();

  list(tab?: MasterDataTabId): MasterDataRecord[] {
    const filtered = tab ? this.records.filter((r) => r.tab === tab) : this.records;
    return JSON.parse(JSON.stringify(filtered));
  }

  create(input: MasterDataCreateInput, userName: string): MasterDataRecord {
    const { record, records } = createMasterDataRecord(this.records, input, userName);
    this.records = records;
    return JSON.parse(JSON.stringify(record));
  }

  bulkCreate(
    inputs: MasterDataCreateInput[],
    userName: string
  ): { created: MasterDataRecord[]; errors: Array<{ index: number; errors: string[] }> } {
    const result = bulkCreateMasterDataRecords(this.records, inputs, userName, {
      knownSkus: KNOWN_SKUS,
    });
    this.records = result.records;
    return {
      created: JSON.parse(JSON.stringify(result.created)),
      errors: result.errors,
    };
  }

  update(id: string, patch: MasterDataUpdateInput, userName: string): MasterDataRecord {
    const { record, records } = updateMasterDataRecord(this.records, id, patch, userName);
    this.records = records;
    return JSON.parse(JSON.stringify(record));
  }

  advanceStatus(id: string, userName: string, note?: string): MasterDataRecord {
    const { record, records } = advanceMasterDataRecordStatus(
      this.records,
      id,
      userName,
      note
    );
    this.records = records;
    return JSON.parse(JSON.stringify(record));
  }

  sendBackToDraft(id: string, userName: string, note?: string): MasterDataRecord {
    const { record, records } = sendBackToDraftMasterDataRecord(
      this.records,
      id,
      userName,
      note
    );
    this.records = records;
    return JSON.parse(JSON.stringify(record));
  }

  remove(id: string): boolean {
    const before = this.records.length;
    this.records = deleteMasterDataRecord(this.records, id);
    return this.records.length < before;
  }
}

export const masterDataRepository = new MasterDataRepository();
