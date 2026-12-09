import * as THREE from '../three/three.module.js';
import { VRButton } from '../three/webxr/VRButton.js';
import { XRControllerModelFactory } from '../three/webxr/XRControllerModelFactory.js';
import Stage from "./Stage.js";

/**
 * Stage with WebXR: the VR button, the controller models and their pointing rays.
 * Orbit camera on the page, headset camera in a session.
 *
 * Events ( addEventListener ): sessionstart, sessionend.
 */
export default class XRStage extends Stage {
	/**
	 * @param {HTMLElement} container
	 * @param {import( "./ClientSession.js" ).default} session
	 * @param {import( "./Stage.js" ).StageOptions & { button?: boolean }} [options] - button: adds the VR button ( default true )
	 */
	constructor ( container, session, options = { } ) {
		super( container, session, options );

		const xr = this.renderer.xr;
		xr.enabled = true;

		this.#addControllers( );

		xr.addEventListener( "sessionstart", ( ) => this.dispatchEvent( { type: "sessionstart" } ) );
		xr.addEventListener( "sessionend", ( ) => this.dispatchEvent( { type: "sessionend" } ) );

		if ( options.button ?? true ) {
			document.body.appendChild( VRButton.createButton( this.renderer ) );
		}
	}

	/** @returns {boolean} */
	get presenting ( ) {
		return this.renderer.xr.isPresenting;
	}

	/**
	 * Controller models ( grip space ) and a pointing line on each target ray.
	 */
	#addControllers ( ) {
		const xr = this.renderer.xr;
		const lineGeometry = new THREE.BufferGeometry( ).setFromPoints( [ new THREE.Vector3( 0, 0, 0 ), new THREE.Vector3( 0, 0, - 1 ) ] );
		const controllerModelFactory = new XRControllerModelFactory( );

		for ( const index of [ 0, 1 ] ) {
			const controller = xr.getController( index );
			controller.add( new THREE.Line( lineGeometry ) );

			const grip = xr.getControllerGrip( index );
			grip.add( controllerModelFactory.createControllerModel( grip ) );

			this.scene.add( controller, grip );
		}
	}
}
