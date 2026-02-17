/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { ProcessItem } from '../../../base/common/processes.js';
import { IRemoteDiagnosticError, PerformanceInfo, SystemInfo } from '../../diagnostics/common/diagnostics.js';
import { createDecorator } from '../../instantiation/common/instantiation.js';

// Since data sent through the service is serialized to JSON, functions will be lost, so Color objects
// should not be sent as their 'toString' method will be stripped. Instead convert to strings before sending.
export interface WindowStyles {
	backgroundColor?: string;
	color?: string;
}
export interface WindowData {
	styles: WindowStyles;
	zoomLevel: number;
}

export enum IssueSource {
	VSCode = 'vscode',
	Extension = 'extension',
	Marketplace = 'marketplace'
}
export interface ISettingSearchResult {
	extensionId: string;
	key: string;
	score: number;
}

export const IProcessService = createDecorator<IProcessService>('processService');

// Process Explorer (separate window) - used by electron-sandbox processExplorer
export interface ProcessExplorerStyles {
	backgroundColor?: string;
	color?: string;
	listHoverBackground?: string;
	listHoverForeground?: string;
	listFocusBackground?: string;
	listFocusForeground?: string;
	listFocusOutline?: string;
	listActiveSelectionBackground?: string;
	listActiveSelectionForeground?: string;
	listHoverOutline?: string;
	scrollbarShadowColor?: string;
	scrollbarSliderActiveBackgroundColor?: string;
	scrollbarSliderBackgroundColor?: string;
	scrollbarSliderHoverBackgroundColor?: string;
}

export interface ProcessExplorerData {
	pid: number;
	zoomLevel: number;
	styles: ProcessExplorerStyles;
	platform: string;
	applicationName: string;
}

import type { ISandboxConfiguration } from '../../../base/parts/sandbox/common/sandboxTypes.js';

export interface ProcessExplorerWindowConfiguration extends ISandboxConfiguration {
	data: ProcessExplorerData;
}

export const IProcessMainService = createDecorator<IProcessMainService>('processMainService');

export interface IProcessMainService extends IProcessService {
	readonly _serviceBrand: undefined;
	openProcessExplorer(data: ProcessExplorerData): Promise<void>;
	stopTracing?(): Promise<void>;
}

export interface IResolvedProcessInformation {
	readonly pidToNames: [number, string][];
	readonly processes: {
		readonly name: string;
		readonly rootProcess: ProcessItem | IRemoteDiagnosticError;
	}[];
}

export interface IProcessService {

	readonly _serviceBrand: undefined;

	resolveProcesses(): Promise<IResolvedProcessInformation>;

	getSystemStatus(): Promise<string>;
	getSystemInfo(): Promise<SystemInfo>;
	getPerformanceInfo(): Promise<PerformanceInfo>;
}
