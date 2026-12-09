import TransformController from "../SyncModulesViews/Controllers/TransformController.js";
import SceneGraphController from "../SyncModulesViews/Controllers/SceneGraphController.js";

/**
 * Transform gizmos of a Stage: one for modules with a transform, one for the nodes of a GLTFModule.
 * The tool fits the selected module. Mouse drives the gizmos directly, other pointers ( XR rays )
 * through pointer( ). The stage orbit controls are disabled while dragging.
 *
 * Choosing what is selected belongs to the app.
 */
export default class ToolSet {
	static modes = [ "translate", "rotate", "scale" ];

	#transform;
	#sceneGraph;
	#active;
	#module;

	/**
	 * @param {import( "./Stage.js" ).default} stage
	 */
	constructor ( stage ) {
		this.#transform = new TransformController( stage.camera, stage.domElement );
		this.#sceneGraph = new SceneGraphController( stage.camera, stage.domElement );

		for ( const tool of [ this.#transform, this.#sceneGraph ] ) {
			stage.scene.add( tool.getHelper( ), tool.object3D );
			tool.addEventListener( "dragging-changed", ( event ) => stage.controls.enabled = !event.value );
		}
	}

	/** @returns {import( "../SyncModules/Core/ModuleCore.js" ).default|undefined} selected module */
	get module ( ) {
		return this.#module;
	}

	/** @returns {TransformController|SceneGraphController|undefined} tool of the selected module */
	get active ( ) {
		return this.#active;
	}

	/** @returns {boolean} a gizmo is dragged or hovered: a click belongs to it */
	get busy ( ) {
		return this.#active !== undefined && ( this.#active.dragging || this.#active.axis !== null );
	}

	/**
	 * Attaches the fitting gizmo, none for undefined or a module without transform.
	 * @param {import( "../SyncModules/Core/ModuleCore.js" ).default} [module]
	 */
	select ( module ) {
		this.#module = module;
		this.#transform.setModule( undefined );
		this.#sceneGraph.setModule( undefined );
		this.#active = undefined;

		if ( module?.type == "GLTFModule" ) {
			this.#sceneGraph.setModule( module );
			this.#active = this.#sceneGraph;
		} else if ( module?.updateTransform !== undefined ) {
			this.#transform.setModule( module );
			this.#active = this.#transform;
		} else {
			this.#module = undefined;
		}
	}

	/**
	 * translate -> rotate ( local space ) -> scale -> translate
	 */
	cycleMode ( ) {
		const tool = this.#active;
		if ( tool === undefined ) {
			return;
		}

		const modes = ToolSet.modes;
		const mode = modes[ ( modes.indexOf( tool.mode ) + 1 ) % modes.length ];
		tool.setMode( mode );
		tool.setSpace( mode == "rotate" ? "local" : "world" );
	}

	/**
	 * Drives the active gizmo with a ray ( XR controllers ).
	 * @param {import( "./InputRouter.js" ).PointerEvent} event
	 */
	pointer ( event ) {
		const tool = this.#active;
		if ( tool === undefined ) {
			return;
		}

		tool.getRaycaster( ).ray.copy( event.ray );
		switch ( event.phase ) {
			case "down":
				tool.pointerDown( null );
				break;
			case "up":
				tool.pointerUp( null );
				break;
			case "move":
				tool.pointerHover( null );
				tool.pointerMove( null );
				break;
		}
	}
}
