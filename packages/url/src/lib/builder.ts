import type { UrlOptions } from "./url.js";

type QueryParams = Record<string, string | number | boolean | undefined>;

const protocolsWithTrailingSlash = new Set([
  "http",
  "https",
  "ftp",
  "ws",
  "wss",
  "file",
]);

function replaceLoneSurrogates(value: string): string {
  return value.replace(
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
    "\uFFFD",
  );
}

function removeLeadingTrailingSlashes(input: string): string {
  while (input.startsWith("/")) {
    input = input.slice(1);
  }
  while (input.endsWith("/")) {
    input = input.slice(0, -1);
  }
  return input;
}

export class UrlBuilder {
  private protocolValue: string = "http";
  private domainValue: string = "";
  private usernameValue?: string;
  private passwordValue?: string;
  private portValue?: number;
  private readonly pathSegments: string[] = [];
  private queryParams: QueryParams = {};
  private hashValue: string = "";

  private readonly omitEmptyValues: boolean;

  constructor({ omitEmptyValues = true }: UrlOptions = {}) {
    this.omitEmptyValues = omitEmptyValues;
  }

  /** @deprecated Normalize slashes with domain() or path() instead. */
  removeLeadingTrailingSlashes(input: string): string {
    return removeLeadingTrailingSlashes(input);
  }

  protocol(protocol: string): Omit<this, "protocol"> {
    this.protocolValue = protocol.replace(/:$/, "");
    return this;
  }

  domain(domain: string): Omit<this, "domain"> {
    this.domainValue = removeLeadingTrailingSlashes(domain);
    return this;
  }

  path(path: string): Omit<this, "path"> {
    this.pathSegments.push(removeLeadingTrailingSlashes(path));
    return this;
  }

  param(key: string, value: string | number | boolean | undefined): this {
    if (value !== undefined && !(this.omitEmptyValues && value === "")) {
      this.queryParams[key] = value;
    }
    return this;
  }

  hash(hash: string): this {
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
    let authority = this.domainValue;

    if (this.portValue != null) {
      authority = `${authority}:${this.portValue}`;
    }
    if (this.usernameValue != null || this.passwordValue != null) {
      let userinfo = encodeURIComponent(
        replaceLoneSurrogates(this.usernameValue ?? ""),
      );
      if (this.passwordValue != null) {
        userinfo = `${userinfo}:${encodeURIComponent(replaceLoneSurrogates(this.passwordValue))}`;
      }
      authority = `${userinfo}@${authority}`;
    }

    return `${this.protocolValue}://${authority}${path}${queryString}${this.hashValue}`;
  }
}
