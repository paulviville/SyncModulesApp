import * as THREE from '../three/three.module.js';
import ViewsRegistry from "../SyncModulesViews/index.js";
import CameraController from "../SyncModulesViews/Controllers/CameraController.js";
import Picker from "./Picker.js";

/**
 * @typedef {Object} StageOptions
 * @property {number} [background] - clear color, default 0xcccccc
 * @property {boolean} [debug] - axes and grid helpers
 */

/**
 * @callback FrameCallback
 * @param {number} time
 * @param {XRFrame} [frame]
 */

/**
 * @callback RenderPass
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {THREE.PerspectiveCamera} camera
 */

/**
 * Rendering of a ClientSession: renderer, scene, lights, the views of the modules, the animation loop
 * and an orbit camera. Never creates nor changes modules, besides the camera module set on controls.
 *
 * Each frame: the frame callbacks ( input, apps ) in their order of addition, then the render pass.
 */
export default class Stage extends THREE.EventDispatcher {
	#container;
	#renderer;
	#scene;
	#camera;
	#controls;
	#viewsRegistry;
	#picker;
	#frameCallbacks = [ ];
	#renderPass;
	#resizeObserver;

	/**
	 * @param {HTMLElement} container - holds the canvas, fills the window if document.body
	 * @param {import( "./ClientSession.js" ).default} session
	 * @param {StageOptions} [options]
	 */
	constructor ( container, session, { background = 0xcccccc, debug = false } = { } ) {
		super( );

		this.#container = container;

		this.#renderer = new THREE.WebGLRenderer( { antialias: true } );
		this.#renderer.autoClear = false;
		this.#renderer.setPixelRatio( window.devicePixelRatio );
		container.appendChild( this.#renderer.domElement );

		this.#scene = new THREE.Scene( );
		this.#scene.background = new THREE.Color( background );
		this.#camera = new THREE.PerspectiveCamera( 50, 1, 0.1, 100 );
		this.#camera.position.set( -2, 3, -3 );
		this.#controls = new CameraController( this.#camera, this.#renderer.domElement );

		const ambientLight = new THREE.AmbientLight( 0xffffff, 0.3 );
		const pointLight = new THREE.PointLight( 0xffffff, 120 );
		pointLight.position.set( -2, 3, -4 );
		this.#scene.add( ambientLight, pointLight );

		if ( debug ) {
			this.#scene.add( new THREE.AxesHelper( ), new THREE.GridHelper( ) );
		}

		this.#viewsRegistry = new ViewsRegistry( session.modulesRegistry );
		this.#scene.add( this.#viewsRegistry );
		this.#picker = new Picker( this.#viewsRegistry );

		if ( container === document.body ) {
			window.addEventListener( "resize", ( ) => this.resize( ) );
		} else {
			this.#resizeObserver = new ResizeObserver( ( ) => this.resize( ) );
			this.#resizeObserver.observe( container );
		}
		this.resize( );
	}

	/** @returns {THREE.WebGLRenderer} */
	get renderer ( ) {
		return this.#renderer;
	}

	/** @returns {HTMLCanvasElement} */
	get domElement ( ) {
		return this.#renderer.domElement;
	}

	/** @returns {THREE.Scene} */
	get scene ( ) {
		return this.#scene;
	}

	/** @returns {THREE.PerspectiveCamera} */
	get camera ( ) {
		return this.#camera;
	}

	/** @returns {CameraController} orbit controls, setModule to sync the camera */
	get controls ( ) {
		return this.#controls;
	}

	/** @returns {ViewsRegistry} */
	get viewsRegistry ( ) {
		return this.#viewsRegistry;
	}

	/** @returns {Picker} */
	get picker ( ) {
		return this.#picker;
	}

	/**
	 * @param {THREE.Ray} ray - world space
	 * @param {import( "./Picker.js" ).PickFilter} [filter]
	 * @returns {import( "./Picker.js" ).PickResult|undefined}
	 */
	pick ( ray, filter ) {
		return this.#picker.pick( ray, filter );
	}

	/**
	 * @param {import( "../SyncModules/Core/ModuleCore.js" ).default} module
	 * @returns {import( "../SyncModulesViews/ViewCore.js" ).default|undefined}
	 */
	getView ( module ) {
		return this.#viewsRegistry.getView( module.UUID );
	}

	/**
	 * Shows or hides the view of a module, here only.
	 * @param {import( "../SyncModules/Core/ModuleCore.js" ).default} module
	 * @param {boolean} visible
	 */
	setViewVisible ( module, visible ) {
		const view = this.getView( module );
		if ( view ) {
			view.visible = visible;
		}
	}

	/**
	 * Called each frame before rendering, in order of addition.
	 * @param {FrameCallback} callback
	 * @returns {( ) => void} removes the callback
	 */
	addFrameCallback ( callback ) {
		this.#frameCallbacks.push( callback );
		return ( ) => {
			const index = this.#frameCallbacks.indexOf( callback );
			if ( index != -1 ) {
				this.#frameCallbacks.splice( index, 1 );
			}
		};
	}

	/**
	 * Replaces the default render ( scene from the stage camera ), undefined restores it.
	 * @param {RenderPass} [renderPass]
	 */
	setRenderPass ( renderPass ) {
		this.#renderPass = renderPass;
	}

	/**
	 * Fits the canvas and the camera to the container.
	 */
	resize ( ) {
		const fullWindow = this.#container === document.body;
		const width = fullWindow ? window.innerWidth : this.#container.clientWidth;
		const height = fullWindow ? window.innerHeight : this.#container.clientHeight;
		if ( width == 0 || height == 0 ) {
			return;
		}

		this.#renderer.setSize( width, height, fullWindow );
		this.#camera.aspect = width / height;
		this.#camera.updateProjectionMatrix( );
	}

	start ( ) {
		this.#renderer.setAnimationLoop( ( time, frame ) => this.#animate( time, frame ) );
	}

	stop ( ) {
		this.#renderer.setAnimationLoop( null );
	}

	/**
	 * @param {number} time
	 * @param {XRFrame} [frame]
	 */
	#animate ( time, frame ) {
		for ( const callback of [ ...this.#frameCallbacks ] ) {
			callback( time, frame );
		}

		if ( this.#renderPass ) {
			this.#renderPass( this.#renderer, this.#scene, this.#camera );
		} else {
			this.#renderer.render( this.#scene, this.#camera );
		}
	}
}
