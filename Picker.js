import { Raycaster } from '../three/three.module.js';

/**
 * @typedef {Object} PickFilter
 * @property {string[]} [types] - module types that can be picked, any module if omitted
 * @property {boolean} [skipLocked] - locked modules cannot be picked ( default true )
 * @property {number} [maxDistance] - default Infinity
 */

/**
 * @typedef {Object} PickResult
 * @property {import( "../SyncModules/Core/ModuleCore.js" ).default} module
 * @property {number} distance
 * @property {import( "../three/three.module.js" ).Vector3} point - world space
 */

/**
 * Spatial queries on the views of a ViewsRegistry. Needs no renderer: works for a Stage and for a
 * headless app holding its own ViewsRegistry.
 *
 * A hit belongs to the closest view above the hit mesh whose module passes the filter.
 * Only meshes are hit ( lines and helpers are not ), hidden objects are ignored.
 */
export default class Picker {
	#viewsRegistry;
	#raycaster = new Raycaster( );

	/**
	 * @param {import( "../SyncModulesViews/ViewsRegistry.js" ).default} viewsRegistry
	 */
	constructor ( viewsRegistry ) {
		this.#viewsRegistry = viewsRegistry;
	}

	/**
	 * Closest module hit by a ray.
	 * @param {import( "../three/three.module.js" ).Ray} ray - world space
	 * @param {PickFilter} [filter]
	 * @returns {PickResult|undefined}
	 */
	pick ( ray, filter = { } ) {
		const { maxDistance = Infinity } = filter;

		this.#raycaster.ray.copy( ray );
		this.#raycaster.far = maxDistance;
		const intersections = this.#raycaster.intersectObject( this.#viewsRegistry, true );

		for ( const hit of intersections ) {
			if ( !hit.object.isMesh ) {
				continue;
			}

			const module = this.#moduleOf( hit.object, filter );
			if ( module !== undefined ) {
				return { module, distance: hit.distance, point: hit.point };
			}
		}

		return undefined;
	}

	/**
	 * Module of the closest view above object passing the filter, undefined if none or if the object
	 * is hidden.
	 * @param {import( "../three/three.module.js" ).Object3D} object
	 * @param {PickFilter} filter
	 * @returns {import( "../SyncModules/Core/ModuleCore.js" ).default|undefined}
	 */
	#moduleOf ( object, filter ) {
		const { types, skipLocked = true } = filter;
		const registryModule = this.#viewsRegistry.module;

		let found;
		for ( let node = object; node && node !== this.#viewsRegistry; node = node.parent ) {
			if ( !node.visible ) {
				return undefined;
			}

			const module = node.module;
			if ( found !== undefined || module === undefined || module === registryModule ) {
				continue;
			}

			if ( types !== undefined && !types.includes( module.type ) ) {
				continue;
			}

			if ( skipLocked && module.lock ) {
				return undefined;
			}

			found = module;
		}

		return found;
	}
}
