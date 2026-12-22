type QueryParams = Record<string, string | number | boolean | undefined>;

const protocolsWithTrailingSlash = new Set([
  "http",
  "https",
  "ftp",
  "ws",
  "wss",
  "file",
]);

export class UrlBuilder {
  private protocolValue: string = "http";
  private domainValue: string = "";
  private usernameValue: string = "";
  private passwordValue: string = "";
  private portValue: number | undefined;
  private readonly pathSegments: string[] = [];
  private queryParams: QueryParams = {};
  private hashValue: string = "";

  removeLeadingTrailingSlashes(input: string): string {
    while (input.startsWith("/")) {
      input = input.slice(1);
    }
    while (input.endsWith("/")) {
      input = input.slice(0, -1);
    }
    return input;
  }

  protocol(protocol: string): Omit<this, "protocol"> {
    this.protocolValue = protocol.replace(/:$/, ""); // Remove trailing colon if present
    return this;
  }

  domain(domain: string): Omit<this, "domain"> {
    this.domainValue = this.removeLeadingTrailingSlashes(domain);
    return this;
  }

  path(path: string): Omit<this, "path"> {
    this.pathSegments.push(this.removeLeadingTrailingSlashes(path));
    return this;
  }

  param(key: string, value: string | number | boolean | undefined): this {
    if (value !== undefined) {
      this.queryParams[key] = value;
    }
    return this;
  }

  hash(hash: string): this {
    // Append hash, removing leading hashes
    this.hashValue = this.hashValue + `#${hash.replace(/^#+/, "")}`;
    return this;
  }

  username(username: string): Omit<this, "username"> {
    this.usernameValue = username;
    return this;
  }

  password(password: string): Omit<this, "password"> {
    this.passwordValue = password;
    return this;
  }

  port(port: number): Omit<this, "port"> {
    this.portValue = port;
    return this;
  }

  toURL(): URL {
    const urlString = this.build();
    return new URL(urlString);
  }

  get href(): string {
    return this.build();
  }

  build(): string {
    if (!this.domainValue) {
      throw new Error("Domain is required to build the URL.");
    }

    let path =
      this.pathSegments.length > 0 ? `/${this.pathSegments.join("/")}` : "";

    // Handle trailing slash for certain protocols when no path is provided
    if (
      this.pathSegments.length === 0 &&
      protocolsWithTrailingSlash.has(this.protocolValue)
    ) {
      path += "/";
    }

    const query = Object.keys(this.queryParams)
      .map(
        (key) =>
          `${encodeURIComponent(key)}=${encodeURIComponent(String(this.queryParams[key]))}`,
      )
      .join("&");
    const queryString = query ? `?${query}` : "";
    const hashString = this.hashValue ? this.hashValue : "";
    let authority = this.domainValue;
    if (this.portValue !== undefined) {
      authority = `${authority}:${this.portValue}`;
    }
    if (this.usernameValue !== "" || this.passwordValue !== "") {
      let userinfo = this.usernameValue;
      if (this.passwordValue !== "") {
        userinfo = `${userinfo}:${this.passwordValue}`;
      }
      authority = `${userinfo}@${authority}`;
    }

    return new URL(
      `${this.protocolValue}://${authority}${path}${queryString}${hashString}`,
    ).href;
  }
}
