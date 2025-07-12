export class SpotifyRepository {
  private kv: KVNamespace;

  constructor(kvNamespace: KVNamespace) {
    this.kv = kvNamespace;
  }

  async getAccessToken(): Promise<string | null> {
    return await this.kv.get('spotify_access_token');
  }

  async setAccessToken(token: string, expiresIn: number): Promise<void> {
    await this.kv.put('spotify_access_token', token, { expirationTtl: expiresIn });
  }
}
