import { qrCode } from "./view-model";

export const QrPage = ({ url }: { url: string }) => {
    const { size, path } = qrCode(url);
    // A quiet zone of 2 modules around the code, as scanners need it
    const viewBox = `-2 -2 ${size + 4} ${size + 4}`;

    return (
        <div class="qr">
            <svg viewBox={viewBox} role="img" aria-label="QR code with the link to this card">
                <path d={path} shape-rendering="crispEdges" />
            </svg>
        </div>
    );
};
