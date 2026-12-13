import {Item} from "./types.ts";
import {Transport} from "@graphiql/toolkit/src/create-transport/types.ts";

export type OAuthFlowType = 'direct' | 'standard' | 'servicea';

export const AUTH_TYPES: { key: OAuthFlowType, name: string }[] = [
    {key: 'standard', name: 'Standard flow via GUI'},
    {key: 'direct', name: 'Direct access'},
    {key: 'servicea', name: 'Service account'}
];

export interface OAuth {
    clientId: string,
    realm: string,
    flowType: OAuthFlowType    ,
    tokenUrl?: string,
    redirectUri?: string,
    authViaUIUrl?: string,
    clientSecret?: string,
    username?: string,
    password?: string

}

export interface Server extends Item {
    name: string,
    url: string,
    headers?: Record<string, string>[],
    oauth?: OAuth,
    id: string,
    lastEditTimestamp?: number,

    transport?: Transport,
}

export function buildServer(defaults: Omit<Server, 'id'>): Server {
    const d: Server = {
        name: defaults.name,
        url: defaults.url,
        headers: [],
        id: Math.random().toString(36).substring(2, 8),
        lastEditTimestamp: Date.now(),
    }

    return Object.assign(d, defaults);
}

export function buildOAuth(defaults: OAuth): OAuth {
    const d: OAuth = {
        clientId: defaults.clientId,
        realm: defaults.realm,
        flowType: 'direct',
    }

    return Object.assign(d, defaults);
}
