(function () {
    "use strict";

    function getURLParams() {
        return Object.fromEntries(new URL(window.location.href).searchParams);
    }

    // envType (the portal's environment) -> CDN folder; keep in sync with client.js constants
    var FOLDER_BY_ENV_TYPE = {
        production: 'dashboard',
        staging: 'dashboard',
        qa: 'qa-dashboard',
        local: 'qa-dashboard'
    };

    // client.js version -> CDN host, as in the portal's version picker; 2.0 and 1.x use richrelevance
    var CDN_HOST_BY_VERSION = {
        '2.1': 'cdn.algorecs.com'
    };
    var DEFAULT_CDN_HOST = 'cdn.richrelevance.com';

    // Optional p13n.js (p13nJsFileVersion param) -> URL by environment; same envType groups as above.
    // Without it, or if it fails to load, the R3 objects are plain placeholder objects.
    var P13N_URL_BY_VERSION = {
        '1.x': {
            production: 'https://media.richrelevance.com/rrserver/js/1.2/p13n.js',
            qa: 'https://media-qa.richrelevance.com/50141/rrserver/js/1.2/p13n.js'
        },
        '2.0': {
            production: 'https://media.richrelevance.com/rrserver/js/2.0/p13n.js',
            qa: 'https://media-qa.richrelevance.com/50141/rrserver/js/2.0/p13n.js'
        },
        '2.1': {
            production: 'https://media.algorecs.com/rrserver/js/2.1/p13n.js',
            qa: 'https://media-qa.algorecs.com/50141/rrserver/js/2.1/p13n.js'
        }
    };
    var P13N_ENV_BY_ENV_TYPE = {
        production: 'production',
        staging: 'production',
        qa: 'qa',
        local: 'qa'
    };
    var P13N_LOAD_TIMEOUT_MS = 10000;

    var templateHelpers = {
        // Repeat element N times (backward compatible with enhanced features)
        repeat: function (element, count, idAttribute) {
            if (!idAttribute) {
                // Original behavior - no IDs
                return Array(count).fill(element).join('');
            }

            // Generate unique elements with IDs
            return Array.from({ length: count }, (_, i) => {
                let result = element;

                // Check if using new config-based approach
                if (idAttribute.config && idAttribute.placeholders) {
                    idAttribute.placeholders.forEach(placeholder => {
                        const config = idAttribute.config[placeholder];

                        if (config) {
                            let value;
                            if (config.useIndex) {
                                // Use index with proper formatting
                                value = i === 0 ? config.prefix : `${config.prefix}${i}`;
                            } else {
                                value = config.prefix;
                            }
                            result = result.replace(new RegExp(placeholder, 'g'), value);
                        }
                    });
                } else {
                    // OLD API: Simple placeholder replacement (backward compatible)
                    result = result.replace(
                        new RegExp(idAttribute.placeholder, 'g'),
                        `${idAttribute.prefix}${i || ''}`
                    );
                }

                return result;
            }).join('');
        },

        // Common reusable elements
        elements: {
            mainHeader: `<div class="algonomy-dummy-preview-header col-md-12" id="algonomy-dummy-header"></div>`,
            thumbnail: `<div class="algonomy-dummy-preview-img-thumbnail" id="{{THUMB_ID}}" algonomy-dummy-product-id="{{THUMB_ID}}"></div>`,
            infoStrip: `<div class="algonomy-dummy-preview-item-info-strip" id="{{STRIP_ID}}" algonomy-dummy-product-id="{{STRIP_ID}}"></div>`,
            previewImg: `<div class="algonomy-dummy-preview-img" algonomy-dummy-product-id="{{PREVIEW_IMG_ID}}"></div>`,
            previewImgWithImg: `<div class="algonomy-dummy-preview-img"><img src="" alt="" /></div>`,
            button: function (text) {
                return `<div class="algonomy-dummy-preview-button">${text}</div>`;
            },
            infoStripWithClass: function (className) {
                return `<div class="algonomy-dummy-preview-item-info-strip ${className}"></div>`;
            },
            col: function (size, content, extraClass = '') {
                return content.replace(/^<div\s+class="([^"]*)"/, `<div class="$1 col-md-${size}${extraClass ? ' ' + extraClass : ''}"`);
            }
        },

        // Standard grid wrapper
        wrapInGrid: function (content, id, extraClass = '') {
            return `
                <div class="row algonomy-dummy-preview-body${extraClass ? ' ' + extraClass : ''}" id="algonomy-dummy-${id}">
                    <div class="col-xs-12">
                        <div class="algonomy-dummy-row">
                            ${content}
                        </div>
                    </div>
                </div>
            `;
        }
    };

    // Page Templates Generator
    var pageTemplates = {

        item_page: function () {
            var h = templateHelpers;
            var e = h.elements;

            return `
                ${e.mainHeader}
                <div class="algonomy-dummy-item-page row preview-body" id="algonomy-dummy-item-page">
                    <div class="col-xs-12">
                        <div class="algonomy-dummy-item-page-row row">
                            <div class="algonomy-dummy-preview-lhs col-md-6">
                                ${e.previewImgWithImg}
                                <div class="algonomy-dummy-preview-img-thumbnails">
                                    ${h.repeat(e.thumbnail, 3, { placeholder: '{{THUMB_ID}}', prefix: 'item-thumbnail' })}
                                </div>
                            </div>
                            <div class="algonomy-dummy-preview-rhs col-md-6">
                                <div class="algonomy-dummy-preview-item-info">
                                    ${h.repeat(e.infoStrip, 3, { placeholder: '{{STRIP_ID}}', prefix: 'item-info-strip' })}
                                    ${e.button('Add to Cart')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        },

        category_page: function () {
            var h = templateHelpers;
            var e = h.elements;

            var listItem = `
                <div class="algonomy-dummy-category-column col-md-3" algonomy-dummy-product-id="{{PRODUCT_ID}}">
                    <div class="algonomy-dummy-category-product" algonomy-dummy-product-id="{{PRODUCT_ID}}">
                        <div class="algonomy-dummy-preview-img" id="{{PREVIEW_IMG_ID}}" algonomy-dummy-product-id="{{PRODUCT_ID}}"></div>
                        <div class="algonomy-dummy-preview-img-thumbnail" algonomy-dummy-product-id="{{PRODUCT_ID}}"></div>
                        <div class="algonomy-dummy-preview-img-thumbnail" algonomy-dummy-product-id="{{PRODUCT_ID}}"></div>
                    </div>
                </div>
            `;

            return `${e.mainHeader} ${h.wrapInGrid(
                h.repeat(listItem, 8, {
                    placeholders: ['{{PRODUCT_ID}}', '{{PREVIEW_IMG_ID}}'],
                    config: {
                        '{{PRODUCT_ID}}': {
                            prefix: 'dummy',
                            useIndex: true
                        },
                        '{{PREVIEW_IMG_ID}}': {
                            prefix: 'dummy',
                            useIndex: true
                        }
                    }
                }),
                'categoryPage',
                'category-page'
            )}`;
        },

        cart_page: function () {
            var h = templateHelpers;
            var e = h.elements;

            var cartItem = `
        <div class="algonomy-dummy-cart-item row" algonomy-dummy-product-id="{{PRODUCT_ID}}">
            <div class="algonomy-dummy-cart-item-left col-md-3" algonomy-dummy-product-id="{{PRODUCT_ID}}">
                ${e.col(12, e.previewImg)}
                <div class="algonomy-dummy-preview-img-thumbnail col-md-12" algonomy-dummy-product-id="{{PRODUCT_ID}}"></div>
            </div>
            <div class="algonomy-dummy-cart-item-right col-md-9" algonomy-dummy-product-id="{{PRODUCT_ID}}">
                <div class="algonomy-dummy-preview-item-info-strip" algonomy-dummy-product-id="{{PRODUCT_ID}}"></div>
            </div>
        </div>
    `;

            return `
        ${e.mainHeader}
        <div class="algonomy-dummy-cart-page row preview-body" id="algonomy-dummy-cart-page">
            <div class="col-xs-12">
                ${h.repeat(cartItem, 2, {
                placeholders: ['{{PRODUCT_ID}}', '{{PREVIEW_IMG_ID}}'],
                config: {
                    '{{PRODUCT_ID}}': {
                        prefix: 'dummy',
                        useIndex: true
                    },
                    '{{PREVIEW_IMG_ID}}': {
                        prefix: 'dummy',
                        useIndex: true
                    }
                }
            })}
                <div class="algonomy-dummy-preview-cart-summary"></div>
                ${e.button('Checkout')}
            </div>
        </div>
    `;
        },

        home_page: function () {
            var h = templateHelpers;
            var e = h.elements;

            var productCard = `
                <div class="algonomy-dummy-list-item col-md-3 col-sm-6 mb-4" id="{{HOME_PRODUCT_ID}}">
                    ${e.previewImg}
                    <div class="algonomy-dummy-preview-item-info">
                        ${h.repeat(e.infoStrip, 2, { placeholder: '{{STRIP_ID}}', prefix: 'dummy' })}
                        ${e.button('View Details')}
                    </div>
                </div>
            `;

            return `
                ${e.mainHeader}
                <div class="algonomy-dummy-home-page row preview-body" id="algonomy-dummy-home-page">
                    <div class="col-xs-12">
                        <div class="row">
                            <div class="col-md-12">
                                <div class="algonomy-dummy-preview-section-title mb-3"></div>
                            </div>
                            ${h.repeat(productCard, 12, { placeholder: '{{HOME_PRODUCT_ID}}', prefix: 'dummy' })}
                        </div>
                    </div>
                </div>
            `;
        }
    };

    // Get current page template based on pageType
    // Get URL parameters
    let { envType = 'qa', pageType, clientJsFileVersion, p13nJsFileVersion } = getURLParams();

    // The page type actually rendered (unknown values fall back to the item page)
    const renderedPageType = Object.hasOwn(pageTemplates, pageType) && typeof pageTemplates[pageType] === "function" ? pageType : 'item_page';

    function getPageTemplate() {
        return pageTemplates[renderedPageType]();
    }

    // Render the page template
    function renderTemplate() {
        var pageContent = getPageTemplate();
        var mainContainer = $('#algonomy-dummy-preview-container');
        mainContainer.html(pageContent);
    };

    renderTemplate();

    // This page is served from our CDN, and the CDN origin is trusted by preview.js, so
    // client.js is only loaded from a fixed CDN host and folder and a known version.
    if (!Object.hasOwn(FOLDER_BY_ENV_TYPE, envType)) {
        console.error('Dummy preview not started: envType is missing or not a known environment');
        return;
    }
    if (!/^(1\.x|\d+\.\d+)$/.test(clientJsFileVersion || '')) {
        console.error('Dummy preview not started: invalid clientJsFileVersion');
        return;
    }
    const cdnHost = Object.hasOwn(CDN_HOST_BY_VERSION, clientJsFileVersion) ? CDN_HOST_BY_VERSION[clientJsFileVersion] : DEFAULT_CDN_HOST;
    const scriptURLPath = clientJsFileVersion === '1.x' ? `clientjs-dev/client.js` : `clientjs/${clientJsFileVersion}/client.js`;

    // Placeholder page values; preview.js merges the real ones from the portal's handshake reply
    const PLACEHOLDER = {
        //siteId: '1698', // RichRelevance Demo
        apiKey: 'c4d3764d15a6cea7',
        apiClientKey: "47ff0b7cdbd00114",
        baseUrl: "https://recs.richrelevance.com/rrserver/",
        userId: "1234",
        sessionId: "5678",
        placements: renderedPageType,
        itemId: "dummy"
    };

    // Resolves true once the script has run, false if it failed or timed out
    function loadScript(src, timeoutMs) {
        return new Promise(function (resolve) {
            var timer;
            var tag = document.createElement('script');
            var done = function (loaded) {
                clearTimeout(timer);
                resolve(loaded);
            };
            tag.src = src;
            tag.onload = function () { done(true); };
            tag.onerror = function () { done(false); };
            if (timeoutMs) {
                timer = setTimeout(function () { done(false); }, timeoutMs);
            }
            document.head.appendChild(tag);
        });
    }

    function getP13nUrl() {
        if (!p13nJsFileVersion) {
            return null;
        }
        if (!Object.hasOwn(P13N_URL_BY_VERSION, p13nJsFileVersion)) {
            console.error('p13n.js not loaded: invalid p13nJsFileVersion');
            return null;
        }
        return P13N_URL_BY_VERSION[p13nJsFileVersion][P13N_ENV_BY_ENV_TYPE[envType]];
    }

    // R3 objects as a p13n integration creates them (new r3_common() / new r3_item())
    function createP13nObjects() {
        var common = new window.r3_common();
        common.setApiKey(PLACEHOLDER.apiKey);
        common.setBaseUrl(PLACEHOLDER.baseUrl);
        common.setUserId(PLACEHOLDER.userId);
        common.setSessionId(PLACEHOLDER.sessionId);
        common.addPlacementType(renderedPageType);
        common.apiClientKey = PLACEHOLDER.apiClientKey; // no p13n setter
        common.placements = PLACEHOLDER.placements;
        window.R3_COMMON = common;

        if (renderedPageType === 'item_page') {
            var item = new window.r3_item();
            item.setId(PLACEHOLDER.itemId);
            window.R3_ITEM = item;
        }
    }

    // Plain objects, as before p13n.js support
    function createPlainObjects() {
        window.R3_COMMON = {
            apiKey: PLACEHOLDER.apiKey,
            apiClientKey: PLACEHOLDER.apiClientKey,
            baseUrl: PLACEHOLDER.baseUrl,
            userId: PLACEHOLDER.userId,
            sessionId: PLACEHOLDER.sessionId,
            placements: PLACEHOLDER.placements
        };
    }

    async function start() {
        var p13nUrl = getP13nUrl();
        var p13nLoaded = false;
        if (p13nUrl) {
            p13nLoaded = await loadScript(p13nUrl, P13N_LOAD_TIMEOUT_MS) &&
                typeof window.r3_common === 'function' && typeof window.r3_item === 'function';
            if (!p13nLoaded) {
                console.error('p13n.js not loaded: ' + p13nUrl + '; using plain R3 objects');
            }
        }
        try {
            if (p13nLoaded) {
                createP13nObjects();
            } else {
                createPlainObjects();
            }
        } catch (e) {
            console.error('Could not create R3 objects with p13n.js; using plain R3 objects', e);
            createPlainObjects();
        }

        // client.js starts only once the R3 objects exist
        loadScript(`https://${cdnHost}/${FOLDER_BY_ENV_TYPE[envType]}/applications/${scriptURLPath}`);
    }

    start();
})();