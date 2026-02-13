// ===============================
// Minimap - Overhead and Side Views
// ===============================
"use strict";

function DrawMinimap(){
    if (!showMinimaps) return;  // Skip if minimaps disabled
    var ctx = screendata.context;
    var mmScale = uiScale.minimap;
    var size = Math.floor(200 * mmScale);  // minimap size in pixels (scaled)
    var range = minimapZoomRange;  // world units to show (adjustable via slider)
    var margin = Math.floor(10 * mmScale);
    var cx = screendata.canvas.width - size - margin;  // top-right corner
    var cy = margin;

    // Draw background
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(cx, cy, size, size);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, size, size);

    // Draw terrain colors from color map
    var scale = size / (range * 2);
    for(var py = 0; py < size; py += 2){
        for(var px = 0; px < size; px += 2){
            // Map screen pos to world pos
            var wx = camera.x + (px - size/2) / scale;
            var wy = camera.y + (py - size/2) / scale;

            // Sample color map
            var mapX = Math.floor(wx) & (map.width - 1);
            var mapY = Math.floor(wy) & (map.height - 1);
            var col = map.color[(mapY << map.shift) + mapX];

            // Extract RGB (stored as ABGR)
            var r = col & 0xFF;
            var g = (col >> 8) & 0xFF;
            var b = (col >> 16) & 0xFF;

            ctx.fillStyle = 'rgb('+r+','+g+','+b+')';
            ctx.fillRect(cx + px, cy + py, 2, 2);
        }
    }

    // Draw player as triangle pointing in look direction
    var pcx = cx + size/2;  // player center on minimap
    var pcy = cy + size/2;

    // Draw cube as a 2D square (clipped to minimap bounds)
    var cubeOffsetX = (cube.x - camera.x) * scale;
    var cubeOffsetY = (cube.y - camera.y) * scale;
    var cubeHalfSizePx = (cube.size / 2) * scale;
    // Only draw if any part of cube is visible on minimap
    if (Math.abs(cubeOffsetX) < size/2 + cubeHalfSizePx &&
        Math.abs(cubeOffsetY) < size/2 + cubeHalfSizePx) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx, cy, size, size);  // Clip to minimap bounds
        ctx.clip();
        ctx.fillStyle = 'rgba(200, 50, 50, 0.7)';  // Semi-transparent red
        ctx.fillRect(
            pcx + cubeOffsetX - cubeHalfSizePx,
            pcy + cubeOffsetY - cubeHalfSizePx,
            cubeHalfSizePx * 2,
            cubeHalfSizePx * 2
        );
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 2;
        ctx.strokeRect(
            pcx + cubeOffsetX - cubeHalfSizePx,
            pcy + cubeOffsetY - cubeHalfSizePx,
            cubeHalfSizePx * 2,
            cubeHalfSizePx * 2
        );
        ctx.restore();
    }
    // Draw camera frustum as the entire visible FOV triangle
    var angle = camera.angle;
    var hFov = DisplayConfig.fov.current * Math.PI / 180;  // horizontal FOV in radians

    // Extend frustum to the edge of the minimap (full visible range)
    var frustumLength = size / 2;  // extends to edge of minimap
    var frustumHalfWidth = Math.tan(hFov / 2) * frustumLength;

    ctx.save();
    // Clip to minimap rectangle so frustum doesn't extend outside
    ctx.beginPath();
    ctx.rect(cx, cy, size, size);
    ctx.clip();
    ctx.translate(pcx, pcy);
    ctx.rotate(-angle);

    // Draw filled frustum triangle
    ctx.beginPath();
    ctx.moveTo(0, 0);  // player position (apex)
    ctx.lineTo(-frustumHalfWidth, -frustumLength);  // left edge at far end
    ctx.lineTo(frustumHalfWidth, -frustumLength);   // right edge at far end
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,0,0.25)';
    ctx.fill();

    // Draw frustum edge lines for visibility
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-frustumHalfWidth, -frustumLength);
    ctx.moveTo(0, 0);
    ctx.lineTo(frustumHalfWidth, -frustumLength);
    ctx.strokeStyle = 'rgba(255,255,0,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();

    // Draw small player dot at center
    ctx.beginPath();
    ctx.arc(pcx, pcy, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'yellow';
    ctx.fill();
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 1;
    ctx.stroke();


    // Draw view direction line (blue line - where camera is looking)
    var viewLineLen = 25 * scale;  // 25 world units
    ctx.save();
    ctx.translate(pcx, pcy);
    ctx.rotate(-angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -viewLineLen);  // line pointing in look direction
    ctx.strokeStyle = 'rgba(0,100,255,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Title
    ctx.fillStyle = 'white';
    ctx.font = '10px Arial';
    ctx.fillText('OVERHEAD [' + minimapZoomRange + '] Z=zoom', cx + 5, cy + 12);

    // === SIDE VIEW MINIMAP ===
    DrawSideView(ctx);

    // === LEGEND BOX ===
    DrawMinimapLegend(ctx);
}

// Side view showing terrain profile and player height
function DrawSideView(ctx){
    var mmScale = uiScale.minimap;
    var width = Math.floor(200 * mmScale);   // minimap width (scaled)
    var height = Math.floor(80 * mmScale);   // minimap height (scaled)
    var margin = Math.floor(10 * mmScale);
    var sx = screendata.canvas.width - width - margin;  // top-right, below main minimap
    var sy = margin + Math.floor(210 * mmScale); // below the square minimap

    var rangeForward = sideViewZoomRange;  // world units to show forward (adjustable via slider)
    var rangeBack = Math.max(2, Math.floor(rangeForward / 6));  // world units to show behind
    var heightRange = Math.max(10, Math.floor(rangeForward / 2));  // world units of height to show

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(sx, sy, width, height);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx, sy, width, height);

    // Calculate look direction
    var fx = -Math.sin(camera.angle);
    var fy = -Math.cos(camera.angle);

    // Find min/max terrain height in view for scaling
    var minH = camera.height - Math.max(5, Math.floor(rangeForward / 6));
    var maxH = camera.height + Math.max(5, Math.floor(rangeForward / 3));

    // Calculate scale factors (pixels per world unit)
    var scaleX = width / (rangeForward + rangeBack);
    var scaleY = height / (maxH - minH);

    // Helper to convert world coords to screen coords
    function toScreen(dist, worldZ){
        var px = sx + ((dist + rangeBack) / (rangeForward + rangeBack)) * width;
        var py = sy + height - ((worldZ - minH) / (maxH - minH)) * height;
        return {x: px, y: py};
    }

    // Draw terrain profile (raw terrain without player height offset)
    ctx.beginPath();
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 2;
    var firstPoint = true;
    for(var d = -rangeBack; d <= rangeForward; d += 5){
        var wx = camera.x + fx * d;
        var wy = camera.y + fy * d;
        var terrainZ = getRawTerrainHeight(wx, wy);
        var p = toScreen(d, terrainZ);
        if(firstPoint){
            ctx.moveTo(p.x, p.y);
            firstPoint = false;
        } else {
            ctx.lineTo(p.x, p.y);
        }
    }
    ctx.stroke();

    // Fill terrain area
    ctx.lineTo(sx + width, sy + height);
    ctx.lineTo(sx, sy + height);
    ctx.closePath();
    ctx.fillStyle = 'rgba(100,100,100,0.5)';
    ctx.fill();

    // Draw raw ground level line at camera position (for reference)
    var rawGroundAtCam = getRawTerrainHeight(camera.x, camera.y);
    var groundLine = toScreen(0, rawGroundAtCam);
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, groundLine.y);
    ctx.lineTo(sx + width, groundLine.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw player with proper human proportions
    // Human proportions: total height, head = 1/8, torso = 3/8, legs = 4/8
    var totalPlayerHeight = playerHeightOffset / 0.93;
    var headDiameter = totalPlayerHeight / 8;
    var torsoHeight = totalPlayerHeight * 3 / 8;
    var torsoWidth = totalPlayerHeight / 5;  // shoulder width
    var legLength = totalPlayerHeight * 4 / 8;

    // Calculate world Z positions (camera.height = eye level, eyes are ~40% down from head top)
    var headTopZ = camera.height + headDiameter * 0.4;
    var headBottomZ = camera.height - headDiameter * 0.6;  // chin/neck
    var torsoBottomZ = headBottomZ - torsoHeight;  // waist
    var feetZ = torsoBottomZ - legLength;  // feet position (moves with player)

    // Convert to screen coordinates
    var headCenter = toScreen(0, camera.height);
    var headRadius = Math.max(3, headDiameter * scaleY / 2);
    var torsoTop = toScreen(0, headBottomZ);
    var torsoBottom = toScreen(0, torsoBottomZ);
    var feetPos = toScreen(0, feetZ);
    var torsoWidthPx = Math.max(4, torsoWidth * scaleX);

    // Draw head (yellow circle)
    ctx.beginPath();
    ctx.arc(headCenter.x, headCenter.y, headRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'yellow';
    ctx.fill();
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw torso (yellow rectangle attached to bottom of head)
    // Screen Y is inverted: higher world Z = lower screen Y, so torsoBottom.y > torsoTop.y
    var torsoHeightPx = torsoBottom.y - torsoTop.y;
    ctx.fillStyle = 'yellow';
    ctx.fillRect(torsoTop.x - torsoWidthPx/2, torsoTop.y, torsoWidthPx, torsoHeightPx);
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 1;
    ctx.strokeRect(torsoTop.x - torsoWidthPx/2, torsoTop.y, torsoWidthPx, torsoHeightPx);

    // Draw legs (two lines from waist to feet - fixed length, moves with player)
    var legWidth = Math.max(1, torsoWidthPx / 4);
    var legSpacing = torsoWidthPx / 3;
    ctx.strokeStyle = 'yellow';
    ctx.lineWidth = legWidth;
    // Left leg
    ctx.beginPath();
    ctx.moveTo(torsoBottom.x - legSpacing/2, torsoBottom.y);
    ctx.lineTo(feetPos.x - legSpacing/2, feetPos.y);
    ctx.stroke();
    // Right leg
    ctx.beginPath();
    ctx.moveTo(torsoBottom.x + legSpacing/2, torsoBottom.y);
    ctx.lineTo(feetPos.x + legSpacing/2, feetPos.y);
    ctx.stroke();

    // Draw max jump height indicator (green line from feet to max jump apex)
    // Physics: max height = v²/(2g), with gravity ~0.5 and typical deltaTime, roughly jumpStrength * 1.2
    var maxJumpFeetZ = rawGroundAtCam + player.jumpMaxStrength * 1.2;  // max height feet can reach
    var jumpApex = toScreen(0, maxJumpFeetZ);
    // Vertical line from current feet to max jump feet position
    ctx.beginPath();
    ctx.moveTo(feetPos.x, feetPos.y);
    ctx.lineTo(jumpApex.x, jumpApex.y);
    ctx.strokeStyle = '#00ff88';  // light green (distinct from cyan gun)
    ctx.lineWidth = 1;
    ctx.stroke();
    // Horizontal tick at jump apex
    var tickWidth = 6;
    ctx.beginPath();
    ctx.moveTo(jumpApex.x - tickWidth, jumpApex.y);
    ctx.lineTo(jumpApex.x + tickWidth, jumpApex.y);
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw vertical FOV cone (same as overhead view's horizontal cone)
    // Calculate actual vertical FOV from aspect ratio (16:9) and horizontal FOV
    var hFov = DisplayConfig.fov.current * Math.PI / 180;  // horizontal FOV in radians
    var aspectRatio = DisplayConfig.resolution.aspectRatio;
    var vFov = 2 * Math.atan(Math.tan(hFov / 2) / aspectRatio);  // vertical FOV in radians

    // Use accurate pitch calculation matching the camera projection
    var screenCenterY = screendata.canvas.height / 2;
    var fovPitch = Math.atan((camera.horizon - screenCenterY) / camera.focalLength);
    var fovConeRange = 30;  // world units for cone length (matches overhead view)

    // Calculate the top and bottom edges of the FOV cone
    var topAngle = fovPitch + vFov / 2;
    var bottomAngle = fovPitch - vFov / 2;

    var topEndZ = camera.height + Math.tan(topAngle) * fovConeRange;
    var bottomEndZ = camera.height + Math.tan(bottomAngle) * fovConeRange;

    var coneStart = toScreen(0, camera.height);
    var coneTopEnd = toScreen(fovConeRange, topEndZ);
    var coneBottomEnd = toScreen(fovConeRange, bottomEndZ);

    ctx.beginPath();
    ctx.moveTo(coneStart.x, coneStart.y);
    ctx.lineTo(coneTopEnd.x, coneTopEnd.y);
    ctx.lineTo(coneBottomEnd.x, coneBottomEnd.y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,0,0.2)';
    ctx.fill();

    // Draw view direction (blue line - where you're looking/screen center)
    // Use accurate pitch calculation matching the camera projection
    var viewPitch = Math.atan((camera.horizon - screenCenterY) / camera.focalLength);
    var viewEndDist = 200;
    var viewEndZ = camera.height + Math.tan(viewPitch) * viewEndDist;
    var viewStart = toScreen(0, camera.height);
    var viewEnd = toScreen(viewEndDist, viewEndZ);
    ctx.beginPath();
    ctx.moveTo(viewStart.x, viewStart.y);
    ctx.lineTo(viewEnd.x, viewEnd.y);
    ctx.strokeStyle = 'rgba(0,100,255,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Title
    ctx.fillStyle = 'white';
    ctx.font = '10px Arial';
    ctx.fillText('SIDE VIEW [' + sideViewZoomRange + '] Z=zoom', sx + 5, sy + 12);
}

// Legend box at top-left corner
function DrawMinimapLegend(ctx){
    var mmScale = uiScale.minimap;
    var width = Math.floor(200 * mmScale);
    var height = Math.floor(58 * mmScale);
    var margin = Math.floor(10 * mmScale);
    var lx = margin;  // top-left corner
    var ly = margin;

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(lx, ly, width, height);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 1;
    ctx.strokeRect(lx, ly, width, height);

    // Legend items in two columns
    ctx.font = '10px Arial';
    var col1 = lx + 10;
    var col2 = lx + 105;
    var row1 = ly + 14;
    var row2 = ly + 28;
    var row3 = ly + 42;

    ctx.fillStyle = 'yellow';
    ctx.fillText('\u25CFplayer', col1, row1);
    ctx.fillStyle = 'rgba(0,100,255,1)';
    ctx.fillText('\u2014view', col2, row1);

    ctx.fillStyle = '#00ff88';
    ctx.fillText('|jump', col1, row2);
    ctx.fillStyle = '#ff0000';
    ctx.fillText('\u25A0cube', col2, row2);
    ctx.fillStyle = 'rgba(255,255,0,0.9)';
    ctx.fillText('\u25B3fov', col1, row3);
}
