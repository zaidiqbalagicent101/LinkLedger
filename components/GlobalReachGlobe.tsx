"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Globe from "react-globe.gl";
import type { GlobeMethods } from "react-globe.gl";
import { MeshPhongMaterial } from "three";

type CreatorMarker = { lat: number; lng: number; label: string; color: string };

const creatorMarkers: CreatorMarker[] = [
	{ lat: 40.7, lng: -74, label: "NW", color: "#0e7a5a" },
	{ lat: 34.1, lng: -118.2, label: "CA", color: "#e5a84b" },
	{ lat: 51.5, lng: -0.1, label: "UK", color: "#4f78a8" },
	{ lat: 41.9, lng: 12.5, label: "IT", color: "#d86767" },
	{ lat: 48.8, lng: 2.3, label: "FR", color: "#6d72a8" },
	{ lat: 52.5, lng: 13.4, label: "DE", color: "#b47450" },
	{ lat: 28.6, lng: 77.2, label: "IN", color: "#ef8c5b" },
	{ lat: 19.4, lng: 72.8, label: "MH", color: "#3d8e82" },
	{ lat: 1.3, lng: 103.8, label: "SG", color: "#805f99" },
	{ lat: 35.7, lng: 139.7, label: "JP", color: "#ce6b77" },
	{ lat: -33.9, lng: 151.2, label: "AU", color: "#5d8eb7" },
	{ lat: -23.5, lng: -46.6, label: "BR", color: "#6ca76b" },
	{ lat: 19.4, lng: -99.1, label: "MX", color: "#a87963" },
	{ lat: 25.2, lng: 55.3, label: "AE", color: "#548d91" },
	{ lat: 30.1, lng: 31.2, label: "EG", color: "#b28a54" },
	{ lat: -1.3, lng: 36.8, label: "KE", color: "#7d9b61" },
	{ lat: 6.5, lng: 3.4, label: "NG", color: "#697eb1" },
	{ lat: -26.2, lng: 28, label: "ZA", color: "#bc735e" },
	{ lat: 37.6, lng: 127, label: "KR", color: "#7689b8" },
	{ lat: 13.7, lng: 100.5, label: "TH", color: "#d18478" },
	{ lat: -6.2, lng: 106.8, label: "ID", color: "#648b74" },
	{ lat: 55.8, lng: 37.6, label: "RU", color: "#7a82a2" },
	{ lat: 59.3, lng: 18.1, label: "SE", color: "#5d91a8" },
	{ lat: 43.7, lng: -79.4, label: "CA", color: "#b06e66" },
];

export default function GlobalReachGlobe() {
	const globeRef = useRef<GlobeMethods | undefined>(undefined);
	const containerRef = useRef<HTMLDivElement>(null);
	const [countries, setCountries] = useState<object[]>([]);
	const [size, setSize] = useState({ width: 620, height: 520 });
	const globeMaterial = useMemo(() => new MeshPhongMaterial({
		color: "#f7faf8",
		transparent: true,
		opacity: 0.96,
		shininess: 12,
	}), []);

	useEffect(() => {
		let active = true;
		fetch(
			"https://raw.githubusercontent.com/vasturiano/globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson"
		)
			.then((response) => response.json())
			.then((data) => {
				if (active) setCountries(data.features ?? []);
			})
			.catch(() => undefined);

		return () => {
			active = false;
		};
	}, []);

	useEffect(() => {
		const globe = globeRef.current;
		if (!globe) return;

		globe.pointOfView({ lat: 18, lng: 18, altitude: 1.72 }, 0);
		const controls = globe.controls();
		controls.autoRotate = true;
		controls.autoRotateSpeed = 0.38;
		controls.enableDamping = true;
		controls.dampingFactor = 0.07;
	}, [countries]);

	useEffect(() => {
		if (!containerRef.current) return;
		const observer = new ResizeObserver(([entry]) => {
			setSize({
				width: Math.round(entry.contentRect.width),
				height: Math.round(entry.contentRect.height),
			});
		});
		observer.observe(containerRef.current);
		return () => observer.disconnect();
	}, []);

	return (
		<div
			ref={containerRef}
			className="relative mx-auto h-[390px] w-full max-w-[620px] sm:h-[470px] lg:h-[520px]"
		>
			<div
				aria-hidden="true"
				className="absolute inset-[10%] rounded-full bg-[radial-gradient(circle,#edf6f1_0%,rgba(237,246,241,0.55)_42%,transparent_68%)] blur-xl"
			/>
			<Globe
				ref={globeRef}
				width={size.width}
				height={size.height}
				backgroundColor="rgba(0,0,0,0)"
				globeImageUrl={null}
				globeMaterial={globeMaterial}
				atmosphereColor="#0e7a5a"
				atmosphereAltitude={0.06}
				hexPolygonsData={countries}
				hexPolygonResolution={3}
				hexPolygonMargin={0.42}
				hexPolygonUseDots={true}
				hexPolygonDotResolution={10}
				hexPolygonCurvatureResolution={2}
				hexPolygonColor={() => "#9aa7a0"}
				hexPolygonAltitude={0.018}
				htmlElementsData={creatorMarkers}
				htmlLat={(marker: object) => (marker as CreatorMarker).lat}
				htmlLng={(marker: object) => (marker as CreatorMarker).lng}
				htmlAltitude={0.055}
				htmlElement={(marker: object) => {
          const creator = marker as CreatorMarker;
					const element = document.createElement("div");
					element.innerHTML = `<span style="width:38px;height:38px;border-radius:999px;border:3px solid #fff;box-shadow:0 4px 14px rgba(18,33,28,.18);background:${creator.color};display:grid;place-items:center;color:#fff;font-size:10px;font-weight:800;font-family:Arial,sans-serif;cursor:pointer">${creator.label}</span>`;
					return element;
				}}
				htmlElementVisibilityModifier={(element, isVisible) => {
					element.style.opacity = isVisible ? "1" : "0";
					element.style.pointerEvents = isVisible ? "auto" : "none";
				}}
			/>
		</div>
	);
}
