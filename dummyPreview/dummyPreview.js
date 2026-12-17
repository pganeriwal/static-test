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
    function getPageTemplate(pageType) {
        const tpl = Object.hasOwn(pageTemplates, pageType) && pageTemplates[pageType];
        return typeof tpl === "function" ? tpl() : pageTemplates.item_page();
    }

    // Get URL parameters
    let { envType = 'qa', pageType, clientJsFileVersion } = getURLParams();

    // Render the page template
    function renderTemplate() {
        var pageContent = getPageTemplate(pageType);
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

    // Placeholder page globals so client.js has an R3_COMMON to start from. preview.js merges
    // the real values from the portal's handshake reply into this object.
    window.R3_COMMON = {
        //siteId: '1698', // RichRelevance Demo
        apiKey: 'c4d3764d15a6cea7',
        apiClientKey: "47ff0b7cdbd00114",
        baseUrl: "https://recs.richrelevance.com/rrserver/",
        userId: "1234",
        sessionId: "5678",
    };

    var scriptUrl = `https://${cdnHost}/${FOLDER_BY_ENV_TYPE[envType]}/applications/${scriptURLPath}`;
    var scriptTag = document.createElement('script');
    scriptTag.src = scriptUrl;
    document.head.appendChild(scriptTag);
})();