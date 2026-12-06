import { BaseApiService } from "./base.service";

export class SchemaService extends BaseApiService {
  constructor() {
    super("/api");
  }

  // GET /api/schema/
  getSchema(params?: { format?: string; lang?: string }): Promise<Record<string, unknown>> {
    return this.get<Record<string, unknown>>(this.path("/schema/"), { params });
  }
}

export const schemaService = new SchemaService();
