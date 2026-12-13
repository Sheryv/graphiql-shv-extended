import {Server} from "./server.ts";
import {createTransport} from "@graphiql/toolkit";
import {findCurrentServer, STORE_SELECTED, STORE_STATUS} from "./store.ts";
import {Transport, TransportRequest, TransportResponse} from "@graphiql/toolkit/src/create-transport/types.ts";
import {getValidToken} from "./auth-token-manager.ts";


async function* mapper(
    mapper: (r: TransportResponse) => TransportResponse = r => r,
    iter: AsyncIterable<TransportResponse>): AsyncIterable<TransportResponse> {
    for await (const req of iter) {
        yield mapper(req)
    }
}


async function addAuth(server: Server, req: TransportRequest, requestStart: Date): Promise<TransportRequest> {
    if (server.oauth) {
        try {
            const tokenData = await getValidToken(server);
            if (tokenData) {
                const {accessToken, expiresAt} = tokenData;
                if (req.headers) {
                    req.headers['Authorization'] = `Bearer ${accessToken}`;
                } else {
                    throw Error(`headers field not found in request object ${req}`)
                }
                STORE_STATUS.setSome({
                    lastAuthResponse: {
                        status: `Token OK, expires at ${new Date(expiresAt).toTimeString()} sec.`,
                        success: true,
                        timestampLocal: requestStart.toLocaleString()
                    }
                })
            } else {
                STORE_STATUS.setSome({
                    lastAuthResponse: {
                        status: `No token fetched, see console`,
                        success: false,
                        timestampLocal: requestStart.toLocaleString()
                    }
                })
            }
        } catch (error) {
            console.error("OAuth authentication error:", error);
            STORE_STATUS.setSome({
                lastAuthResponse: {
                    status: `Error fetching token, see console (${error})`,
                    success: false,
                    timestampLocal: requestStart.toLocaleString()
                }
            })
        }
    } else {
        STORE_STATUS.setSome({
            lastAuthResponse: undefined
        })
    }
    return req
}

function extractServerData(): { url: string, headers: Record<string, string> } {
    const s = findCurrentServer()
    const headers: Record<string, string> = {}

    for (let header of s.headers || []) {
        headers[header.name] = header.value;
    }
    return {url: s.url, headers: headers}
}

export default function createTransportWrapper(server: Server): Transport {
    // const initServer = findCurrentServer();
    // const initHeaders: Record<string, string> = {};
    // for (let header of initServer.headers || []) {
    //     initHeaders[header.name] = header.value;
    // }

    let {url, headers} = extractServerData()
    // let server: Server = findCurrentServer();

    // STORE_SELECTED.subscribe(s => {
    //     server = findCurrentServer()
    //     let e = extractServerData()
    //     url = e.url
    //     headers = e.headers
    // })

    let transport = createTransport({
        get url(): string {
            return url
        },
        get headers(): Record<string, string> {
            return headers
        }
    });
    // initServer.transport = transport;

    console.debug('Fetcher created', transport);

    return {
        url: url,
        // get url(): string {
        //     return url
        // },
        method: transport.method,
        supportedMethods: transport.supportedMethods,
        methodOverride: transport.methodOverride,
        setMethod: transport.setMethod,
        subscribe: transport.subscribe,
        send(request: TransportRequest) {

            let now = new Date();

            // const headers: Record<string, string> = {};
            //
            // for (let header of server.headers || []) {
            //     headers[header.name] = header.value;
            // }

            // if (!server.transport) {
            //     server.transport =  createTransport({
            //         url: server.url,
            //         headers: headers
            //     })
            // }

            const req = {...request};

            try {
                const resolver = transport.send(request)

                if ('return' in resolver) {
                    const iterator = (transport.send(request) as AsyncIterableIterator<TransportResponse>)

                    return mapper(r => {
                        STORE_STATUS.setSome({
                            lastResponse: {
                                body: r.body,
                                status: r.status + ' ' + r.statusText,
                                success: r.ok,
                                operationName: '',
                                length: r.size.response,
                                duration: r.timing.totalMs,
                                timestamp: now.valueOf(),
                                timestampLocal: now.toLocaleString()
                            }
                        })
                        return r;
                    }, iterator)
                } else {
                    return addAuth(server, req, now)
                        .then(() => resolver as Promise<TransportResponse>)
                        .then(r => {
                            STORE_STATUS.setSome({
                                lastResponse: {
                                    body: r.body,
                                    status: r.status + ' ' + r.statusText,
                                    success: r.ok,
                                    operationName: '',
                                    length: r.size.response,
                                    duration: r.timing.totalMs,
                                    timestamp: now.valueOf(),
                                    timestampLocal: now.toLocaleString()
                                }
                            })
                            return r;
                        });
                }

            } catch (error) {
                console.error("Request error:", error);

                const duration = Date.now() - now.valueOf();
                now = new Date();
                STORE_STATUS.setSome({
                    lastResponse: {
                        body: '' + error,
                        status: 'ERROR',
                        success: false,
                        duration: duration,
                        timestamp: now.valueOf(),
                        timestampLocal: now.toLocaleString()
                    }
                })
                throw error;
            }
        }
    }
}

