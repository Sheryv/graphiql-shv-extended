import {GraphiQL} from 'graphiql';
import 'graphiql/style.css';
import {HISTORY_PLUGIN} from '@graphiql/plugin-history';
import '@graphiql/plugin-history/style.css';
import React, {useEffect, useRef, useState} from "react";
import {collectionsPlugin} from '@graphiql/plugin-collections';
import {QUERY_BUILDER_PLUGIN} from '@graphiql/plugin-query-builder';
import createTransportWrapper from "../fetcher.ts";
import {GraphiQLPlugin} from "@graphiql/react";
import {TabManagerPlugin} from "./TabManagerPlugin.tsx";
import {Footer} from "./Footer.tsx";
import TopbarPortal from "./TopbarPortal.tsx";
import {findCurrentServer, STORE_SELECTED, STORE_SERVERS} from "../store.ts";
import {Transport} from "@graphiql/toolkit/src/create-transport/types.ts";

const tabManagerPlugin: GraphiQLPlugin = {
    title: 'Tab Manager',
    icon: () => <span>📁</span>,
    content: () => <TabManagerPlugin/>,
};

const collections = collectionsPlugin()

function App() {
    let lastServer = useRef(findCurrentServer())
    const [fetcher, setFetcher] = useState<Transport>(() => createTransportWrapper(lastServer.current));

    useEffect(() => {
        function updateFetcher() {
            const current = findCurrentServer()
            if (current.id != lastServer.current.id || (current.lastEditTimestamp ?? 0) > (lastServer.current.lastEditTimestamp ?? 0)) {
                setFetcher(createTransportWrapper(current))
                lastServer.current = current;
            }
        }

        const subscriptions = [STORE_SELECTED.subscribe(updateFetcher), STORE_SERVERS.subscribe(updateFetcher)];
        return () => {
            subscriptions.forEach(s => s());
        }

    }, []);


    console.debug("Building App.tsx", fetcher?.url);
    return (
        <div className="wrapper">
            <GraphiQL
                transport={fetcher}
                plugins={[QUERY_BUILDER_PLUGIN, collections, HISTORY_PLUGIN]}
            >
                {/* GraphiQL 6 Toolbar Slot via children configuration */}
                {/*<GraphiQL.Toolbar>*/}
                {/*    {({merge, prettify, copy}) => (*/}
                {/*        <div className="graphiql-toolbar">*/}
                {/*            {prettify}*/}
                {/*            {merge}*/}
                {/*            {copy}*/}
                {/*            <ToolbarButton*/}
                {/*                onClick={() => exportConfig()}*/}
                {/*                label="Export configuration"*/}
                {/*            >*/}
                {/*                <svg xmlns="http://www.w3.org/2000/svg" height="24px" width="24px"*/}
                {/*                     viewBox="0 -960 960 960" fill="currentColor" style={{opacity: 0.6}}>*/}
                {/*                    <path*/}
                {/*                        d="M172.31-180Q142-180 121-201q-21-21-21-51.31v-455.38Q100-738 121-759q21-21 51.31-21h182.3v60h-182.3q-4.62 0-8.46 3.85-3.85 3.84-3.85 8.46v455.38q0 4.62 3.85 8.46 3.84 3.85 8.46 3.85h615.38q4.62 0 8.46-3.85 3.85-3.84 3.85-8.46v-455.38q0-4.62-3.85-8.46-3.84-3.85-8.46-3.85h-182.3v-60h182.3Q818-780 839-759q21 21 21 51.31v455.38Q860-222 839-201q-21 21-51.31 21H172.31ZM480-354 293.85-540.15 336-582.31l114 114V-780h60v311.69l114-114 42.15 42.16L480-354Z"/>*/}
                {/*                </svg>*/}
                {/*            </ToolbarButton>*/}
                {/*            <ImportConfig/>*/}
                {/*        </div>*/}
                {/*    )}*/}
                {/*</GraphiQL.Toolbar>*/}
                <GraphiQL.Footer>
                    <Footer/>
                </GraphiQL.Footer>
            </GraphiQL>
            <TopbarPortal/>
        </div>
    );
}

export default App;
